const { createHandler } = require('@app-core/server');
const createCreatorCard = require('@app/services/creator-card/create');

module.exports = createHandler({
  path: '/creator-cards',
  method: 'post',
  middlewares: [],
  async handler(rc, helpers) {
    const data = await createCreatorCard(rc.body);
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data,
      message: 'Creator Card Created Successfully.',
    };
  },
});
