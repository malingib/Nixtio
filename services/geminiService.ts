import { GoogleGenAI, FunctionDeclaration, Type, Tool } from "@google/genai";
import { AgentConfig, KBArticle } from "../types";

// Define the tools (skills) our agent has
const handoverTool: FunctionDeclaration = {
  name: 'escalateToHuman',
  description: 'Escalate the conversation to a human agent when the user is angry, requests a human, or the AI cannot solve the problem.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      reason: {
        type: Type.STRING,
        description: 'The reason for escalation.',
      },
      sentiment: {
        type: Type.STRING,
        description: 'Current user sentiment (angry, frustrated, neutral).',
      }
    },
    required: ['reason'],
  },
};

const checkOrderTool: FunctionDeclaration = {
  name: 'checkOrderStatus',
  description: 'Check the status of a customer order using their order ID.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderId: {
        type: Type.STRING,
        description: 'The alpha-numeric order ID (e.g., ORD-123).',
      },
    },
    required: ['orderId'],
  },
};

const scheduleCallTool: FunctionDeclaration = {
  name: 'scheduleCallback',
  description: 'Schedule a voice call back for the customer.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      phoneNumber: {
        type: Type.STRING,
        description: 'The customer phone number.',
      },
      time: {
        type: Type.STRING,
        description: 'Requested time for the call.',
      }
    },
    required: ['phoneNumber', 'time'],
  },
};

const tools: Tool[] = [{
  functionDeclarations: [handoverTool, checkOrderTool, scheduleCallTool]
}];

export class SupportAgent {
  private ai: GoogleGenAI;
  private modelName = 'gemini-2.5-flash';
  private chatSession: any;
  private config: AgentConfig;
  private kbArticles: KBArticle[];

  constructor(config: AgentConfig, kbArticles: KBArticle[] = []) {
    this.config = config;
    this.kbArticles = kbArticles;
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    this.initSession();
  }

  private initSession() {
    // Construct the Knowledge Base section
    const kbSection = this.kbArticles.length > 0 
      ? `\n\nUSE THE FOLLOWING KNOWLEDGE BASE ARTICLES TO ANSWER QUESTIONS:\n${this.kbArticles.map(kb => `--- ${kb.title} ---\n${kb.content}`).join('\n\n')}`
      : '';

    const systemInstruction = `
      You are a customer support agent for ${this.config.companyName}, a company in the ${this.config.industry} industry.
      Your tone should be ${this.config.tone}.
      
      Capabilities:
      1. Answer FAQs based on general knowledge of the ${this.config.industry} industry AND the provided Knowledge Base below.
      2. If a user asks about an order, ask for the Order ID, then use the 'checkOrderStatus' tool.
      3. If a user wants to speak on the phone, use 'scheduleCallback'.
      4. If the user is upset or explicitly asks for a human, use 'escalateToHuman'.
      
      If the user speaks in a context like Email, be formal. If WhatsApp, be concise.
      Keep responses helpful. Do not mention you are an AI unless asked directly.

      ${kbSection}
    `;

    this.chatSession = this.ai.chats.create({
      model: this.modelName,
      config: {
        systemInstruction,
        tools: tools,
        temperature: 0.7,
      },
    });
  }

  public async sendMessage(
    msg: string, 
    onToolCall?: (toolName: string, args: any) => Promise<any>
  ): Promise<string> {
    try {
      const result = await this.chatSession.sendMessage({ message: msg });
      
      // Handle Function Calls
      const calls = result.functionCalls;
      if (calls && calls.length > 0) {
        const call = calls[0]; // Assuming single tool call for simplicity in this demo
        let toolResult = { status: 'success', info: 'Action completed.' };

        if (onToolCall) {
          // Execute client-side logic for the tool (e.g., updating UI state)
          toolResult = await onToolCall(call.name, call.args);
        }

        // Send tool response back to Gemini to get the final natural language response
        const toolResponse = await this.chatSession.sendMessage({
          message: [{
            toolResponse: {
              functionResponses: [{
                id: call.id,
                name: call.name,
                response: toolResult
              }]
            }
          }]
        });
        
        return toolResponse.text;
      }

      return result.text;
    } catch (error) {
      console.error("Gemini Error:", error);
      return "I'm having trouble connecting to the system right now. Please try again.";
    }
  }

  public updateConfig(newConfig: AgentConfig, newKB: KBArticle[]) {
    this.config = newConfig;
    this.kbArticles = newKB;
    this.initSession(); // Re-init to apply new system instructions
  }
}