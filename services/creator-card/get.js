const { throwAppError } = require('@app-core/errors');
const creatorCardRepository = require('@app/repository/creator-card');
const messages = require('@app/messages/creator-card');

function serializeCardPublic(doc) {
  const { _id, __v, access_code, ...rest } = doc;
  return { id: _id, ...rest };
}

async function getCreatorCard(serviceData) {
  const { slug } = serviceData;
  const accessCode = serviceData.access_code;

  const card = await creatorCardRepository.findOne({ query: { slug, deleted: null } });

  if (!card) {
    throwAppError(messages.NOT_FOUND, 'NF01');
  }

  if (card.status === 'draft') {
    throwAppError(messages.NOT_FOUND, 'NF02');
  }

  if (card.access_type === 'private' && !accessCode) {
    throwAppError(messages.CARD_PRIVATE, 'AC03');
  }

  if (card.access_type === 'private' && card.access_code !== accessCode) {
    throwAppError(messages.INVALID_ACCESS_CODE, 'AC04');
  }

  return serializeCardPublic(card);
}

module.exports = getCreatorCard;
