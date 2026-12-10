const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Online Interview and Recruitment Management System API',
      version: '1.0.0',
      description:
        'RESTful API for OIRMS covering Authentication, Companies, Jobs, Candidate Profiles, Resumes, Applications, Kanban Pipelines, Interviews, Assessments, Evaluations, Offers, Notifications, and Admin Analytics.',
    },
    servers: [
      {
        url: `${env.serverUrl}/api/v1`,
        description: 'API v1 Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { nullable: true },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'object' }, nullable: true },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
