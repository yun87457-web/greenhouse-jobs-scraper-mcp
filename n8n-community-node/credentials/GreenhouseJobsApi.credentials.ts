import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
	Icon,
} from 'n8n-workflow';

const RAPIDAPI_HOST = 'greenhouse-jobs-scraper-global-careers-api.p.rapidapi.com';

export class GreenhouseJobsApi implements ICredentialType {
	name = 'greenhouseJobsApi';

	displayName = 'Greenhouse Jobs & Boards (RoleSignal) API';

	icon: Icon = { light: 'file:greenhousejobs.svg', dark: 'file:greenhousejobs.dark.svg' };

	documentationUrl = 'https://rapidapi.com/HYunLe/api/greenhouse-jobs-scraper-global-careers-api';

	properties: INodeProperties[] = [
		{
			displayName: 'RapidAPI Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your RapidAPI key subscribed to Greenhouse Jobs & Boards (RoleSignal). The free plan includes monthly trial calls.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'x-rapidapi-key': '={{$credentials.apiKey}}',
				'x-rapidapi-host': RAPIDAPI_HOST,
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: `https://${RAPIDAPI_HOST}`,
			url: '/detect',
			method: 'GET',
			qs: {
				company: 'stripe.com',
			},
		},
	};
}
