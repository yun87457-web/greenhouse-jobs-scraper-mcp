# n8n-nodes-rolesignal-greenhouse-jobs

n8n community node for detecting Greenhouse boards, querying open jobs with salaries, departments, offices, and hiring signals via RapidAPI.

This is an n8n community node with native AI Agent tool support (`usableAsTool: true`) powered by RapidAPI.

## Installation

### n8n Cloud / Verified Community Nodes

Search for **Greenhouse Jobs & Boards (RoleSignal)** in the n8n nodes panel and click **Install**.

### Self-Hosted n8n

Go to **Settings → Community Nodes → Install** and enter `n8n-nodes-rolesignal-greenhouse-jobs`.

## Credentials

1. Subscribe to [Greenhouse Jobs & Boards (RoleSignal) on RapidAPI](https://rapidapi.com/HYunLe/api/greenhouse-jobs-scraper-global-careers-api) (a free trial plan is available).
2. Copy your RapidAPI key from the RapidAPI dashboard.
3. In n8n, create a **Greenhouse Jobs & Boards (RoleSignal) API** credential and paste your RapidAPI key.
4. Click **Save** — n8n verifies the key automatically against the live endpoint.

## Operations

| Operation | Endpoint | Description |
| :--- | :--- | :--- |
| **Detect Company Board** | `GET /detect` | Resolve a company domain or name to its greenhouse board slug |
| **Get Departments** | `GET /departments` | List departments on a Greenhouse board |
| **Get Offices** | `GET /offices` | List offices on a Greenhouse board |
| **Screen Companies** | `POST /screen` | Batch summarize open roles across up to 10 greenhouse companies |
| **Search Jobs** | `POST /jobs` | Fetch normalized greenhouse jobs with salary, remote, and tech filters |

## Worked Examples

### Example 1: Detect Company Board (`stripe.com`)

Live API response (trimmed):

```json
{
  "input": "stripe.com",
  "companyName": "Stripe",
  "companyDomain": "stripe.com",
  "platform": "greenhouse",
  "slug": "stripe",
  "boardUrl": "https://job-boards.greenhouse.io/stripe",
  "apiUrl": "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true&pay_transparency=true",
  "companyIndustry": "Fintech",
  "companyEmployeeCount": 8000,
  "companyHqCountry": "US",
  "companyYcBatch": "Summer 2009",
  "companyDescription": "Stripe is a financial services platform that helps all types of businesses accept payments, build flexible billing models, and..."
}
```

### Example 2: Search Jobs (`stripe.com`)

Live API response (trimmed):

```json
{
  "count": 2,
  "items": [
    {
      "recordType": "job",
      "jobId": "greenhouse:stripe:8485428",
      "nativeId": "8485428",
      "internalJobId": "3678420",
      "requisitionId": "See Opening ID",
      "ats": "greenhouse",
      "companySlug": "stripe",
      "companyName": "Stripe",
      "companyDomain": "stripe.com",
      "companyIndustry": "Fintech"
    }
  ]
}
```

Use n8n's **Split Out** node to iterate over individual records in `items`, `jobs`, `ads`, or `summaries`.

## Error Handling

- `401` / `403`: Verify your RapidAPI key and active subscription to Greenhouse Jobs & Boards (RoleSignal).
- `429`: RapidAPI rate limit or monthly quota reached. Wait briefly or upgrade your plan.
- Enable **Continue On Fail** in node settings to emit `{ "error": "..." }` instead of halting the workflow.

## AI Agent Support

`usableAsTool: true` is enabled so n8n AI Agent nodes can call this node directly as a tool.

## Compatibility

- n8n Nodes API Version: `1` (`strict: true`)
- Node Name: `greenhouseJobs` (`Greenhouse Jobs & Boards (RoleSignal)`)
- Credential Name: `greenhouseJobsApi` (`Greenhouse Jobs & Boards (RoleSignal) API`)
- Source Repository: [yun87457-web/greenhouse-jobs-scraper-mcp](https://github.com/yun87457-web/greenhouse-jobs-scraper-mcp)

## License

MIT
