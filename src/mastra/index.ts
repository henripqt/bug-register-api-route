
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { Observability, DefaultExporter, CloudExporter, SensitiveDataFilter } from '@mastra/observability';
import { weatherWorkflow } from './workflows/weather-workflow';
import { weatherAgent } from './agents/weather-agent';
import { toolCallAppropriatenessScorer, completenessScorer, translationScorer } from './scorers/weather-scorer';
import { registerApiRoute } from '@mastra/core/server';

export const mastra = new Mastra({
  workflows: { weatherWorkflow },
  agents: { weatherAgent },
  scorers: { toolCallAppropriatenessScorer, completenessScorer, translationScorer },
  storage: new LibSQLStore({
    id: "mastra-storage",
    // stores observability, scores, ... into persistent file storage
    url: "file:./mastra.db",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [
          new DefaultExporter(), // Persists traces to storage for Mastra Studio
          new CloudExporter(), // Sends traces to Mastra Cloud (if MASTRA_CLOUD_ACCESS_TOKEN is set)
        ],
        spanOutputProcessors: [
          new SensitiveDataFilter(), // Redacts sensitive data like passwords, tokens, keys
        ],
      },
    },
  }),
  server: {
    apiPrefix: '/my-custom-prefix',
    apiRoutes: [
      {
        method: 'GET',
        path: '/my-custom-prefix/agents',
        handler: async (ctx) => {
          ctx.json({
            message: "this overrides the default /agents route provided by Mastra's server module without giving a runtime error!",
          });
        },
      },
      registerApiRoute(
        '/api/this-gives-a-runtime-error' as unknown as string,
        {
          method: 'GET',
          handler: async (ctx) => {
            ctx.json({ message: 'Even though we should be able to define this registerApiRoute will throw an error when validating the route' });
          },
        },
      ),
      registerApiRoute(
        '/api/this-gives-a-type-error',
        {
          method: 'GET',
          handler: async (ctx) => {
            ctx.json({ message: 'This is a custom API route!' });
          },
        },
      ),
    ]
  },
});
