<div align="center">

# 🛡️ M365 Intune MCP Server

**A Model Context Protocol (MCP) server for Microsoft 365 & Intune.**  
Empower AI assistants to query devices, manage compliance, and look up users — directly through Microsoft Graph API.

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MCP SDK](https://img.shields.io/badge/MCP%20SDK-1.x-blueviolet)](https://github.com/modelcontextprotocol/sdk)
[![Microsoft Graph](https://img.shields.io/badge/Microsoft%20Graph-API-0078D4?logo=microsoft&logoColor=white)](https://developer.microsoft.com/en-us/graph)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Azure App Registration Setup](#-azure-app-registration-setup)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Running the Server](#-running-the-server)
- [Available Tools](#-available-tools)
- [Project Structure](#-project-structure)

---

## 🔍 Overview

The **M365 Intune MCP Server** bridges AI assistants and your Microsoft 365 tenant. Built using the [Model Context Protocol (MCP)](https://modelcontextprotocol.io/), it exposes a set of tools that allow any MCP-compatible AI client (such as Claude, Cursor, or VS Code Copilot Chat) to interact with Intune device management and Azure AD user data — all without leaving the AI interface.

---

## ✨ Features

| Tool | Description |
|---|---|
| 📱 `list_intune_devices` | List all managed devices from Intune with OS and compliance state |
| 🔄 `sync_intune_device` | Force a remote sync on a specific Intune-managed device |
| 👤 `get_m365_user` | Look up a Microsoft 365 user by UPN or email |

---

## 🏗️ Architecture

```
AI Client (Claude / Cursor / etc.)
          │
          │  MCP (stdio)
          ▼
  ┌─────────────────────┐
  │  M365 Intune MCP    │
  │     Server          │
  │  (index.ts / MCP    │
  │    SDK)             │
  └────────┬────────────┘
           │
           │  Microsoft Graph API (HTTPS)
           ▼
  ┌──────────────────────┐
  │  Microsoft 365 /     │
  │  Intune / Azure AD   │
  └──────────────────────┘
```

The server uses `ClientSecretCredential` from `@azure/identity` to authenticate against Microsoft Graph on behalf of the registered Azure AD app.

---

## 📦 Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- An active **Microsoft 365 tenant** with Intune enabled
- An **Azure AD (Entra ID) App Registration** (see below)

---

## 🔐 Azure App Registration Setup

1. Go to the [Azure Portal](https://portal.azure.com) → **Microsoft Entra ID** → **App registrations** → **New registration**.
2. Give it a name (e.g., `m365-intune-mcp`) and register.
3. Under **Certificates & secrets**, create a new **Client secret** and copy the value.
4. Under **API permissions**, add the following **Application permissions** (not Delegated) and click **Grant admin consent**:

| Permission | Type | Purpose |
|---|---|---|
| `DeviceManagementManagedDevices.Read.All` | Application | List & sync devices |
| `DeviceManagementManagedDevices.ReadWrite.All` | Application | Send sync commands |
| `User.Read.All` | Application | Look up user profiles |

5. Note your **Tenant ID**, **Client ID**, and the **Client Secret** you just created. You'll need these in the next step.

---

## 🚀 Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/m365-intune-mcp.git
cd m365-intune-mcp

# 2. Install dependencies
npm install
```

---

## ⚙️ Configuration

Copy the example environment file and fill in your Azure credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
```

> **⚠️ Security Warning:** Never commit your `.env` file to version control. It is already included in `.gitignore`.

---

## ▶️ Running the Server

### Development (with `tsx` hot-reload)

```bash
npx tsx index.ts
```

### Production (compiled JavaScript)

```bash
# Compile TypeScript
npx tsc

# Run the compiled output
node dist/index.js
```

### MCP Client Configuration

To use this server with an MCP-compatible client, add the following to your MCP config (e.g., `mcp_config.json` for Antigravity, or `claude_desktop_config.json` for Claude Desktop):

```json
{
  "mcpServers": {
    "m365-intune": {
      "command": "npx",
      "args": ["tsx", "C:/path/to/m365-intune-mcp/index.ts"],
      "env": {
        "AZURE_TENANT_ID": "your-tenant-id",
        "AZURE_CLIENT_ID": "your-client-id",
        "AZURE_CLIENT_SECRET": "your-client-secret"
      }
    }
  }
}
```

---

## 🛠️ Available Tools

### `list_intune_devices`
Retrieves managed devices from your Intune tenant.

**Input:**
| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `top` | `number` | No | `10` | Number of devices to return |

**Example output:**
```json
[
  {
    "id": "7fc1f2e2-a7d6-43f8-b55d-396feb0bd72f",
    "deviceName": "autopilot-qqqt1",
    "operatingSystem": "Windows",
    "complianceState": "noncompliant",
    "userPrincipalName": "user@contoso.com"
  }
]
```

---

### `sync_intune_device`
Forces a policy/configuration sync on a specific device.

**Input:**
| Parameter | Type | Required | Description |
|---|---|---|---|
| `deviceId` | `string` | ✅ Yes | The Intune device GUID |

---

### `get_m365_user`
Looks up a Microsoft 365 user by their User Principal Name.

**Input:**
| Parameter | Type | Required | Description |
|---|---|---|---|
| `userPrincipalName` | `string` | ✅ Yes | The email/UPN of the user |

**Example output:**
```json
{
  "id": "97c75f26-47d1-4f0a-8ee7-e18bb699ea8e",
  "displayName": "Mac Eddie",
  "jobTitle": "IT Administrator",
  "department": "IT",
  "accountEnabled": true
}
```

---

## 📁 Project Structure

```
m365-intune-mcp/
├── index.ts          # Main MCP server entry point
├── .env              # Local environment variables (ignored by git)
├── .env.example      # Environment variable template
├── package.json      # Dependencies and project metadata
├── tsconfig.json     # TypeScript compiler configuration
├── .gitignore        # Git ignore rules
└── README.md         # This file
```

---

<div align="center">
Built with ❤️ using the <a href="https://modelcontextprotocol.io/">Model Context Protocol</a> &amp; <a href="https://learn.microsoft.com/en-us/graph/overview">Microsoft Graph API</a>
</div>
