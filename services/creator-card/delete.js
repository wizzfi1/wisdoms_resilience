const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const creatorCardRepository = require('@app/repository/creator-card');
const messages = require('@app/messages/creator-card');

const deleteSpec = `root {
  creator_reference string<trim|length:20>
}`;

const parsedDeleteSpec = validator.parse(deleteSpec);

function serializeCard(doc) {
  const { _id, __v, ...rest } = doc;
  return { id: _id, ...rest };
}

async function deleteCreatorCard(serviceData) {
  validator.validate({ creator_reference: serviceData.creator_reference }, parsedDeleteSpec);

  const card = await creatorCardRepository.findOne({
    query: { slug: serviceData.slug, deleted: null },
  });

  if (!card) {
    throwAppError(messages.NOT_FOUND, 'NF01');
  }

  const deletedAt = Date.now();

  await creatorCardRepository.updateOne({
    query: { _id: card._id },
    updateValues: { deleted: deletedAt },
  });

  return serializeCard({ ...card, deleted: deletedAt, updated: deletedAt });
}

module.exports = deleteCreatorCard;
