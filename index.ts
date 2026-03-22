// index.ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { Client } from "@microsoft/microsoft-graph-client";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials/index.js";
import { ClientSecretCredential } from "@azure/identity";
//import * as dotenv from "dotenv";

// Load environment variables from .env file
//dotenv.config();

// 1. Authenticate with Azure / Microsoft Graph
const credential = new ClientSecretCredential(
    process.env.AZURE_TENANT_ID!,
    process.env.AZURE_CLIENT_ID!,
    process.env.AZURE_CLIENT_SECRET!
);

const authProvider = new TokenCredentialAuthenticationProvider(credential, {
    scopes: ["https://graph.microsoft.com/.default"],
});

const graphClient = Client.initWithMiddleware({ authProvider });

// 2. Initialize the MCP Server
const server = new Server(
    {
        name: "m365-intune-mcp",
        version: "1.0.0",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// 3. Define the Tools available to the AI
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "list_intune_devices",
                description: "Retrieves a list of managed devices from Intune, including their compliance state and OS.",
                inputSchema: {
                    type: "object",
                    properties: {
                        top: { type: "number", description: "Number of devices to return (default 10)" },
                    },
                },
            },
            {
                name: "sync_intune_device",
                description: "Forces a sync for a specific Intune managed device.",
                inputSchema: {
                    type: "object",
                    properties: {
                        deviceId: { type: "string", description: "The Intune device ID (GUID)" },
                    },
                    required: ["deviceId"],
                },
            },
            {
                name: "get_m365_user",
                description: "Looks up a Microsoft 365 user by their User Principal Name (UPN) or email.",
                inputSchema: {
                    type: "object",
                    properties: {
                        userPrincipalName: { type: "string", description: "The email or UPN of the user" },
                    },
                    required: ["userPrincipalName"],
                },
            },
        ],
    };
});

// 4. Handle Tool Execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        if (name === "list_intune_devices") {
            const top = (args?.top as number) || 10;
            const devices = await graphClient
                .api("/deviceManagement/managedDevices")
                .top(top)
                .select("id,deviceName,operatingSystem,complianceState,userPrincipalName")
                .get();

            return {
                content: [{ type: "text", text: JSON.stringify(devices.value, null, 2) }],
            };
        }

        if (name === "sync_intune_device") {
            const deviceId = args?.deviceId as string;
            await graphClient.api(`/deviceManagement/managedDevices/${deviceId}/syncDevice`).post({});
            return {
                content: [{ type: "text", text: `Sync command successfully sent to device ID: ${deviceId}` }],
            };
        }

        if (name === "get_m365_user") {
            const upn = args?.userPrincipalName as string;
            const user = await graphClient
                .api(`/users/${upn}`)
                .select("id,displayName,jobTitle,department,accountEnabled")
                .get();
            return {
                content: [{ type: "text", text: JSON.stringify(user, null, 2) }],
            };
        }

        throw new Error(`Tool '${name}' is not supported.`);
    } catch (error: any) {
        return {
            content: [{ type: "text", text: `Microsoft Graph API Error: ${error.message}` }],
            isError: true,
        };
    }
});

// 5. Start the Server over standard input/output
const transport = new StdioServerTransport();
server.connect(transport).then(() => {
    console.error("M365 Intune MCP Server successfully running on stdio");
});