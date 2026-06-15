const { createHandler } = require('@app-core/server');
const deleteCreatorCard = require('@app/services/creator-card/delete');

module.exports = createHandler({
  path: '/creator-cards/:slug',
  method: 'delete',
  middlewares: [],
  async handler(rc, helpers) {
    const data = await deleteCreatorCard({
      ...rc.body,
      slug: rc.params.slug,
    });
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data,
      message: 'Creator Card Deleted Successfully.',
    };
  },
});
