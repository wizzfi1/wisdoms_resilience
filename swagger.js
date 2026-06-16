const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Creator Card API',
    version: '1.0.0',
    description: 'Resilience17 assessment — Creator Card microservice',
  },
  servers: [{ url: process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}` }],
  components: {
    schemas: {
      Link: {
        type: 'object',
        required: ['title', 'url'],
        properties: {
          title: { type: 'string', example: 'YouTube' },
          url: { type: 'string', example: 'https://youtube.com/@georgecooks' },
        },
      },
      Rate: {
        type: 'object',
        required: ['name', 'amount'],
        properties: {
          name: { type: 'string', example: 'IG Story Post' },
          description: { type: 'string', example: 'One story mention' },
          amount: { type: 'integer', minimum: 1, example: 5000000 },
        },
      },
      ServiceRates: {
        type: 'object',
        required: ['currency', 'rates'],
        properties: {
          currency: { type: 'string', enum: ['NGN', 'USD', 'GBP', 'GHS'], example: 'NGN' },
          rates: { type: 'array', items: { $ref: '#/components/schemas/Rate' } },
        },
      },
      CreatorCard: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '01J7K809KYY9151PCVJHY418E' },
          title: { type: 'string', example: 'George Cooks' },
          description: { type: 'string', nullable: true, example: 'Weekly cooking podcast' },
          slug: { type: 'string', example: 'george-cooks' },
          creator_reference: { type: 'string', example: 'crt_8f2k1m9x4p7w3q5z' },
          links: { type: 'array', items: { $ref: '#/components/schemas/Link' } },
          service_rates: { nullable: true, $ref: '#/components/schemas/ServiceRates' },
          status: { type: 'string', enum: ['draft', 'published'] },
          access_type: { type: 'string', enum: ['public', 'private'] },
          access_code: { type: 'string', nullable: true, example: null },
          created: { type: 'integer', example: 1718000000000 },
          updated: { type: 'integer', example: 1718000000000 },
          deleted: { type: 'integer', nullable: true, example: null },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          message: { type: 'string' },
          code: { type: 'string', example: 'NF01' },
        },
      },
      SuccessEnvelope: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'success' },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
    },
  },
  paths: {
    '/creator-cards': {
      post: {
        summary: 'Create a creator card',
        tags: ['Creator Cards'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'creator_reference', 'status'],
                properties: {
                  title: { type: 'string', minLength: 3, maxLength: 100, example: 'George Cooks' },
                  description: {
                    type: 'string',
                    maxLength: 500,
                    example: 'Weekly cooking podcast',
                  },
                  slug: { type: 'string', minLength: 5, maxLength: 50, example: 'george-cooks' },
                  creator_reference: {
                    type: 'string',
                    minLength: 20,
                    maxLength: 20,
                    example: 'crt_8f2k1m9x4p7w3q5z',
                  },
                  links: { type: 'array', items: { $ref: '#/components/schemas/Link' } },
                  service_rates: { $ref: '#/components/schemas/ServiceRates' },
                  status: { type: 'string', enum: ['draft', 'published'], example: 'published' },
                  access_type: { type: 'string', enum: ['public', 'private'], default: 'public' },
                  access_code: {
                    type: 'string',
                    minLength: 6,
                    maxLength: 6,
                    example: 'A1B2C3',
                    description:
                      'Required when access_type is private. Must be exactly 6 alphanumeric characters.',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Card created',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/SuccessEnvelope' },
                    { properties: { data: { $ref: '#/components/schemas/CreatorCard' } } },
                  ],
                },
              },
            },
          },
          400: {
            description: 'Validation error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: {
                  SL02: {
                    summary: 'Slug taken',
                    value: { status: 'error', message: 'Slug is already taken', code: 'SL02' },
                  },
                  AC01: {
                    summary: 'Missing access_code on private card',
                    value: {
                      status: 'error',
                      message: 'access_code is required when access_type is private',
                      code: 'AC01',
                    },
                  },
                  AC05: {
                    summary: 'access_code on public card',
                    value: {
                      status: 'error',
                      message: 'access_code can only be set on private cards',
                      code: 'AC05',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/creator-cards/{slug}': {
      get: {
        summary: 'Retrieve a creator card by slug',
        tags: ['Creator Cards'],
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'george-cooks',
          },
          {
            name: 'access_code',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Required for private cards',
          },
        ],
        responses: {
          200: {
            description: 'Card retrieved (access_code never included in response)',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/SuccessEnvelope' },
                    { properties: { data: { $ref: '#/components/schemas/CreatorCard' } } },
                  ],
                },
              },
            },
          },
          404: {
            description: 'Card not found or is a draft',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: {
                  NF01: {
                    summary: 'Not found / deleted',
                    value: { status: 'error', message: 'Creator card not found', code: 'NF01' },
                  },
                  NF02: {
                    summary: 'Draft card',
                    value: { status: 'error', message: 'Creator card not found', code: 'NF02' },
                  },
                },
              },
            },
          },
          403: {
            description: 'Private card access denied',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: {
                  AC03: {
                    summary: 'No access_code provided',
                    value: {
                      status: 'error',
                      message: 'This card is private. An access code is required',
                      code: 'AC03',
                    },
                  },
                  AC04: {
                    summary: 'Wrong access_code',
                    value: { status: 'error', message: 'Invalid access code', code: 'AC04' },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        summary: 'Soft-delete a creator card',
        tags: ['Creator Cards'],
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'george-cooks',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['creator_reference'],
                properties: {
                  creator_reference: {
                    type: 'string',
                    minLength: 20,
                    maxLength: 20,
                    example: 'crt_8f2k1m9x4p7w3q5z',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Card soft-deleted (deleted field set to Unix ms timestamp)',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/SuccessEnvelope' },
                    { properties: { data: { $ref: '#/components/schemas/CreatorCard' } } },
                  ],
                },
              },
            },
          },
          404: {
            description: 'Card not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: {
                  NF01: {
                    summary: 'Not found',
                    value: { status: 'error', message: 'Creator card not found', code: 'NF01' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: {
          200: {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/SuccessEnvelope' },
                    {
                      properties: {
                        data: {
                          type: 'object',
                          properties: { status: { type: 'string', example: 'ok' } },
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
