const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const creatorCardRepository = require('@app/repository/creator-card');
const messages = require('@app/messages/creator-card');

const createSpec = `root {
  title string<trim|minlength:3|maxlength:100>
  description? string<trim|maxlength:500>
  slug? string<trim|minlength:5|maxlength:50>
  creator_reference string<trim|length:20>
  links[]? {
    title string<trim|minlength:1|maxlength:100>
    url string<trim|maxlength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<trim|minlength:3|maxlength:100>
      description? string<trim|maxlength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<trim|length:6>
}`;

const parsedCreateSpec = validator.parse(createSpec);

function generateBaseSlug(title) {
  return title
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '');
}

function randomSuffix() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return suffix;
}

function serializeCard(doc) {
  const { _id, __v, ...rest } = doc;
  return { id: _id, ...rest };
}

async function resolveUniqueSlug(base) {
  const candidate = base.length >= 5 ? base : `${base}-${randomSuffix()}`;
  const existing = await creatorCardRepository.findOne({
    query: { slug: candidate, deleted: null },
  });
  if (!existing) return candidate;
  return resolveUniqueSlug(`${generateBaseSlug(base)}-${randomSuffix()}`);
}

async function createCreatorCard(serviceData) {
  const validated = validator.validate(serviceData, parsedCreateSpec);

  const accessType = validated.access_type || 'public';
  const { access_code: accessCode } = validated;

  if (accessType === 'private' && !accessCode) {
    throwAppError(messages.ACCESS_CODE_REQUIRED, 'AC01');
  }

  if (accessType !== 'private' && accessCode) {
    throwAppError(messages.ACCESS_CODE_NOT_ALLOWED, 'AC05');
  }

  if (accessCode && !/^[a-zA-Z0-9]+$/.test(accessCode)) {
    throwAppError(messages.INVALID_ACCESS_CODE_FORMAT, 'AC01');
  }

  if (validated.slug && !/^[a-zA-Z0-9\-_]+$/.test(validated.slug)) {
    throwAppError(messages.INVALID_SLUG_FORMAT, 'SL02');
  }

  if (validated.links && validated.links.length > 0) {
    const invalidLink = validated.links.find(
      (link) => !link.url.startsWith('http://') && !link.url.startsWith('https://')
    );
    if (invalidLink) throwAppError(messages.INVALID_URL, 'VALIDATIONERR');
  }

  if (validated.service_rates) {
    if (
      !Array.isArray(validated.service_rates.rates) ||
      validated.service_rates.rates.length === 0
    ) {
      throwAppError(messages.RATES_REQUIRED, 'VALIDATIONERR');
    }
    const invalidRate = validated.service_rates.rates.find(
      (rate) => !Number.isInteger(rate.amount) || rate.amount < 1
    );
    if (invalidRate) throwAppError(messages.INVALID_AMOUNT, 'VALIDATIONERR');
  }

  let finalSlug;

  if (validated.slug) {
    const existing = await creatorCardRepository.findOne({
      query: { slug: validated.slug, deleted: null },
    });
    if (existing) {
      throwAppError(messages.SLUG_TAKEN, 'SL02');
    }
    finalSlug = validated.slug;
  } else {
    finalSlug = await resolveUniqueSlug(generateBaseSlug(validated.title));
  }

  const doc = {
    title: validated.title,
    description: validated.description || null,
    slug: finalSlug,
    creator_reference: validated.creator_reference,
    links: validated.links || [],
    service_rates: validated.service_rates || null,
    status: validated.status,
    access_type: accessType,
    access_code: accessCode || null,
    deleted: null,
  };

  const created = await creatorCardRepository.create(doc);

  return serializeCard(created);
}

module.exports = createCreatorCard;
