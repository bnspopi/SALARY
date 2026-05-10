import { GoogleGenAI } from "@google/genai";
import { MultiStageSchema, MultiStageConfig } from "./schema";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-2.5-pro";

const globalInstruction = "You are an AI system that acts like a compiler for software generation. Convert natural language into structured, validated, executable app configurations. Output must include: UI schema, API schema, DB schema, Auth rules, and Business logic. Always respond in strict valid JSON. Follow a multi-stage pipeline: (1) Intent Extraction, (2) System Design, (3) Schema Generation, (4) Refinement. Detect and repair inconsistencies. Never output partial or invalid JSON.";

export type CompilerStage = "Intent Extraction" | "System Design" | "Schema Generation" | "Refinement" | "Validation & Repair" | "Done" | "Error";

export async function runCompiler(
  prompt: string,
  onProgress: (stage: CompilerStage, details: string) => void
): Promise<MultiStageConfig> {
  try {
    // Stage 1: Intent Extraction
    onProgress("Intent Extraction", "Parsing open-ended prompt into structured intent...");
    const intentRes = await ai.models.generateContent({
      model,
      contents: `Extract user intent into structured form for: ${prompt}`,
      config: {
        systemInstruction: `${globalInstruction}\n\nStage 1: You are an expert compiler extracting user intent for a software application. Identify the core product goal, target users, key features, and edge cases.`,
        responseMimeType: "application/json",
      }
    });
    const intentJSON = intentRes.text;

    // Stage 2: System Design
    onProgress("System Design", "Drafting system architecture, entities, and flows...");
    const designRes = await ai.models.generateContent({
        model,
        contents: `Based on the following parsed intent, define the system architecture, entities, access flows, and roles:
        
Intent:
${intentJSON}`,
        config: {
            systemInstruction: `${globalInstruction}\n\nStage 2: You are a principal systems architect. Translate the intent into clear architecture modules, data entities with properties, execution flows, and access control roles.`,
            responseMimeType: "application/json",
        }
    });
    const designJSON = designRes.text;

    // Stage 3: Schema Generation
    onProgress("Schema Generation", "Generating UI, API, DB, Auth, and Business Logic schemas...");
    const schemaRes = await ai.models.generateContent({
        model,
        contents: `Based on the following architecture and entities, generate the exhaustive UI config, API endpoints, detailed DB schema, auth rules, and business logic.
        
System Design:
${designJSON}`,
        config: {
            systemInstruction: `${globalInstruction}\n\nStage 3: Generate software schemas for UI, API, DB, Auth, and Business logic. Output structured JSON.`,
            responseMimeType: "application/json"
        }
    });

    // Stage 4: Refinement
    onProgress("Refinement", "Resolving cross-layer inconsistencies and matching endpoints to UI...");
    const refinementRes = await ai.models.generateContent({
        model,
        contents: `Review the following schemas. Resolve inconsistencies across layers. Ensure API fields exactly match DB schema columns, and UI component props map to API endpoints.

Draft Schema:
${schemaRes.text}`,
        config: {
            systemInstruction: `${globalInstruction}\n\nStage 4: You are the refinement layer. Ensure strict cross-layer consistency. Output the final refined configuration as JSON. Your output must conform to this schema structure (keys: uiSchema, apiSchema, dbSchema, authSystem, businessLogic).`,
            responseMimeType: "application/json",
        }
    });

    let currentJSON = refinementRes.text;
    
    // Stage 5: Validation & Repair
    onProgress("Validation & Repair", "Enforcing strict schema contracts and repairing inconsistencies...");
    let result = await validateAndRepair(currentJSON, 0, onProgress);
    
    onProgress("Done", "Compilation successful.");
    return result;

  } catch (error: any) {
    onProgress("Error", error.message || "An unknown error occurred during compilation.");
    throw error;
  }
}

function parseCleanJSON(raw: string) {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return JSON.parse(cleaned.trim());
}

async function validateAndRepair(jsonStr: string | undefined, attempt: number, onProgress: (stage: CompilerStage, details: string) => void): Promise<MultiStageConfig> {
  if (attempt > 3) {
    throw new Error("Max repair attempts reached. The system could not generate a strictly valid output.");
  }

  let parsedObj: any;
  try {
     parsedObj = parseCleanJSON(jsonStr || "{}");
  } catch (err: any) {
     onProgress("Validation & Repair", `Attempt ${attempt + 1}: JSON parse failed. Running repair engine...`);
     return await runRepairEngine(jsonStr || "", err.message, attempt, onProgress);
  }

  const validationResult = MultiStageSchema.safeParse(parsedObj);
  
  if (validationResult.success) {
      return validationResult.data;
  } else {
      onProgress("Validation & Repair", `Attempt ${attempt + 1}: Schema discrepancies found. Running targeted repair...`);
      return await runRepairEngine(jsonStr || "", JSON.stringify(validationResult.error.format()), attempt, onProgress);
  }
}

async function runRepairEngine(jsonStr: string, errors: string, attempt: number, onProgress: (stage: CompilerStage, details: string) => void): Promise<MultiStageConfig> {
    const repairPrompt = `The following JSON output contains validation errors. Fix the specific parts mentioned in the errors while strictly maintaining the rest of the structure.
    
ERRORS:
${errors}

TARGET JSON:
${jsonStr}`;

    const res = await ai.models.generateContent({
        model,
        contents: repairPrompt,
        config: {
            systemInstruction: `${globalInstruction}\n\nStage 5 (Repair Engine): You are the Repair Engine. Fix the precise schema errors and missing fields. Eradicate hallucinated fields or logic mismatches. Output STRICTLY the fixed JSON.`,
            responseMimeType: "application/json"
        }
    });

    // Recursively validate again
    return await validateAndRepair(res.text, attempt + 1, onProgress);
}
