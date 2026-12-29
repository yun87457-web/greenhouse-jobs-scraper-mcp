import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const RAPIDAPI_HOST = 'greenhouse-jobs-scraper-global-careers-api.p.rapidapi.com';
const BASE_URL = `https://${RAPIDAPI_HOST}`;

function parseList(value: unknown): string[] {
	if (typeof value !== 'string') return [];
	return value
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item.length > 0);
}

function formatErrorMessage(error: unknown): string {
	const err = error as { httpCode?: number | string; message?: string };
	const code = Number(err?.httpCode);
	if (code === 401 || code === 403) {
		return 'Authentication failed. Check your RapidAPI key and active subscription to Greenhouse Jobs & Boards (RoleSignal).';
	}
	if (code === 429) {
		return 'Rate limit or monthly quota reached on RapidAPI. Wait briefly or upgrade your plan.';
	}
	return err?.message || 'Greenhouse Jobs & Boards (RoleSignal) request failed';
}

export class GreenhouseJobs implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Greenhouse Jobs & Boards (RoleSignal)',
		name: 'greenhouseJobs',
		icon: { light: 'file:greenhousejobs.svg', dark: 'file:greenhousejobs.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Search Greenhouse job boards, departments, offices, and hiring signals',
		defaults: {
			name: 'Greenhouse Jobs & Boards (RoleSignal)',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'greenhouseJobsApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Detect Company Board',
						value: 'detect',
						action: 'Detect greenhouse company board',
						description: 'Resolve a company domain or name to its greenhouse board slug',
					},
					{
						name: 'Get Departments',
						value: 'departments',
						action: 'Get greenhouse departments',
						description: 'List departments on a Greenhouse board',
					},
					{
						name: 'Get Offices',
						value: 'offices',
						action: 'Get greenhouse offices',
						description: 'List offices on a Greenhouse board',
					},
					{
						name: 'Screen Companies',
						value: 'screen',
						action: 'Screen greenhouse companies',
						description: 'Batch summarize open roles across up to 10 greenhouse companies',
					},
					{
						name: 'Search Jobs',
						value: 'jobs',
						action: 'Search greenhouse open jobs',
						description: 'Fetch normalized greenhouse jobs with salary, remote, and tech filters',
					},
				],
				default: 'jobs',
			},
			{
				displayName: 'Company',
				name: 'company',
				type: 'string',
				default: 'stripe.com',
				required: true,
				description: 'Company domain, name, or board slug',
				displayOptions: { show: { operation: ['detect', 'departments', 'offices'] } },
			},
			{
				displayName: 'Companies',
				name: 'companies',
				type: 'string',
				default: 'stripe.com',
				required: true,
				description: 'Comma-separated company domains, names, or board slugs',
				displayOptions: { show: { operation: ['screen'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'jobsOptions',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { operation: ['jobs'] } },
				options: [
					{
						displayName: 'Companies',
						name: 'companies',
						type: 'string',
						default: 'stripe.com',
						description: 'Comma-separated company domains, names, or board slugs',
					},
					{
						displayName: 'Keywords',
						name: 'keywords',
						type: 'string',
						default: '',
						description: 'Optional keyword query across titles and descriptions',
					},
					{
						displayName: 'Max Items',
						name: 'maxItems',
						type: 'number',
						default: 10,
						typeOptions: { minValue: 1, maxValue: 100 },
						description: 'Maximum number of jobs to return',
					},
					{
						displayName: 'Min Salary USD',
						name: 'minSalaryUsd',
						type: 'number',
						default: 0,
						description: 'Minimum annual salary filter in USD',
					},
					{
						displayName: 'Remote Only',
						name: 'remoteOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to return only remote jobs',
					},
					{
						displayName: 'Search All Companies',
						name: 'searchAllCompanies',
						type: 'boolean',
						default: false,
						description: 'Whether to search across all indexed greenhouse boards',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let options: IHttpRequestOptions;

				switch (operation) {
					case 'detect': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/detect`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					case 'jobs': {
						const opts = this.getNodeParameter('jobsOptions', i, {}) as IDataObject;
						const body: IDataObject = {
							maxItems: Number(opts.maxItems ?? 10),
							remoteOnly: opts.remoteOnly ?? false,
							searchAllCompanies: opts.searchAllCompanies ?? false,
						};
						const companies = parseList(opts.companies);
						if (companies.length > 0 && !body.searchAllCompanies) body.companies = companies;
						if (typeof opts.keywords === 'string' && opts.keywords.trim()) body.keywords = opts.keywords.trim();
						if (Number(opts.minSalaryUsd ?? 0) > 0) body.minSalaryUsd = Number(opts.minSalaryUsd);
						options = { method: 'POST', url: `${BASE_URL}/jobs`, body, headers: { 'x-rapidapi-host': RAPIDAPI_HOST, 'Content-Type': 'application/json' }, json: true };
						break;
					}
					case 'screen': {
						const companies = parseList(this.getNodeParameter('companies', i) as string);
						options = { method: 'POST', url: `${BASE_URL}/screen`, body: { companies }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST, 'Content-Type': 'application/json' }, json: true };
						break;
					}
					case 'departments': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/departments`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					case 'offices': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/offices`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					default:
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, { itemIndex: i });
				}

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'greenhouseJobsApi',
					options,
				)) as IDataObject | IDataObject[];

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(response),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: formatErrorMessage(error) }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeOperationError(this.getNode(), formatErrorMessage(error), { itemIndex: i });
			}
		}

		return [returnData];
	}
}
