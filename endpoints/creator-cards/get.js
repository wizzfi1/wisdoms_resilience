const { createHandler } = require('@app-core/server');
const getCreatorCard = require('@app/services/creator-card/get');

module.exports = createHandler({
  path: '/creator-cards/:slug',
  method: 'get',
  middlewares: [],
  async handler(rc, helpers) {
    const data = await getCreatorCard({
      slug: rc.params.slug,
      access_code: rc.query.access_code,
    });
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data,
      message: 'Creator Card Retrieved Successfully.',
    };
  },
});
