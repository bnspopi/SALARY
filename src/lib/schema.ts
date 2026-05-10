import { z } from "zod";

export const MultiStageSchema = z.object({
  uiSchema: z.object({
    pages: z.array(z.object({
      name: z.string(),
      description: z.string(),
      components: z.array(z.string())
    })),
    components: z.array(z.object({
      name: z.string(),
      props: z.record(z.string(), z.any()),
      description: z.string()
    }))
  }),
  apiSchema: z.object({
    endpoints: z.array(z.object({
      path: z.string(),
      method: z.enum(["GET", "POST", "PUT", "DELETE", "PATCH"]),
      requestBody: z.record(z.string(), z.any()).optional(),
      responseBody: z.record(z.string(), z.any()),
      description: z.string(),
      isProtected: z.boolean(),
    }))
  }),
  dbSchema: z.object({
    tables: z.array(z.object({
      name: z.string(),
      columns: z.array(z.object({
        name: z.string(),
        type: z.string(),
        isPrimary: z.boolean().optional(),
        isForeign: z.boolean().optional(),
        references: z.string().optional()
      }))
    })),
    relations: z.array(z.object({
      fromTable: z.string(),
      fromColumn: z.string(),
      toTable: z.string(),
      toColumn: z.string(),
      type: z.enum(["one_to_one", "one_to_many", "many_to_many"])
    }))
  }),
  authSystem: z.object({
    roles: z.array(z.object({
      name: z.string(),
      permissions: z.array(z.string())
    })),
    rules: z.array(z.object({
      endpointOrResource: z.string(),
      allowedRoles: z.array(z.string())
    }))
  }),
  businessLogic: z.array(z.object({
    feature: z.string(),
    logic: z.string()
  }))
});

export type MultiStageConfig = z.infer<typeof MultiStageSchema>;
