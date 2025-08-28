# Receipt Processing Application for Knightway Mobile Haulers

A web-based solution for employees to submit expense receipts via SMS or email, with OCR data extraction using OpenAI Vision API and integration with QuickBooks Online.

## Features

- **Multi-channel Receipt Submission**: Submit receipts via SMS (Twilio) or email (SendGrid)
- **AI-Powered OCR**: Extract receipt data using OpenAI Vision API
- **Project Matching**: Automatically match receipts to projects
- **Admin Dashboard**: Review, approve, and manage receipts
- **QuickBooks Integration**: Create expense entries in QuickBooks Online
- **Audit Logging**: Track all actions for compliance
- **Automated Workflows**: Process receipts with minimal manual intervention
- **Secure File Storage**: Store and manage receipt files securely
- **Comprehensive Reporting**: Generate expense reports and analytics

## Prerequisites

- Node.js v20.2.1 or later
- Supabase account
- Twilio account (for SMS submissions)
- SendGrid account (for email submissions)
- OpenAI API key (for OCR)
- QuickBooks Online developer account
- Vercel account (for deployment)
- Git (for version control)

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/receipt-processor.git
cd receipt-processor
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update the `.env` file with your API keys and configuration:
   - Get your Supabase credentials from your project settings
   - Add your OpenAI API key
   - Configure Twilio and SendGrid credentials
   - Set up QuickBooks OAuth2 credentials

### 4. Set Up Supabase

1. Install the Supabase CLI:
   ```bash
   npm install -g supabase --unsafe-perm
   ```

2. Log in to Supabase:
   ```bash
   supabase login
   ```

3. Link your project:
   ```bash
   supabase link --project-ref your-project-ref
   ```
   (Find your project ref in your Supabase project settings)

4. Run the setup script to initialize the database and storage:
   ```bash
   chmod +x ./scripts/setup-supabase.sh
   ./scripts/setup-supabase.sh
   ```

### 5. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to access the application.

## Environment Variables

Required environment variables (set in `.env`):

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SUPABASE_PROJECT_ID=your-project-ref

# OpenAI Configuration
OPENAI_API_KEY=your-openai-api-key

# Twilio Configuration
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=your-twilio-phone-number

# SendGrid Configuration
SENDGRID_API_KEY=your-sendgrid-api-key
SENDGRID_FROM_EMAIL=your-sendgrid-from-email

# QuickBooks Online Configuration
QBO_CLIENT_ID=your-qbo-client-id
QBO_CLIENT_SECRET=your-qbo-client-secret
QBO_REDIRECT_URI=your-qbo-redirect-uri
QBO_ENVIRONMENT=sandbox  # or production

# Microsoft Graph Configuration (for project sync)
MICROSOFT_CLIENT_ID=your-microsoft-client-id
MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
MICROSOFT_TENANT_ID=your-microsoft-tenant-id

# Application Settings
NODE_ENV=development  # or production
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Development

### Running Tests

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate test coverage report
npm run test:coverage
```

### Linting and Formatting

```bash
# Run ESLint
npm run lint

# Fix linting issues
npm run lint:fix

# Format code with Prettier
npm run format
```

## Deployment

### Prerequisites

1. Vercel CLI installed globally:
   ```bash
   npm install -g vercel
   ```

2. Log in to Vercel:
   ```bash
   vercel login
   ```

### Deployment Steps

1. **Build the Application**
   ```bash
   npm run build
   ```

2. **Deploy to Vercel**
   ```bash
   vercel --prod
   ```
   Follow the prompts to link your project or create a new one.

3. **Deploy Supabase Functions**
   ```bash
   chmod +x ./scripts/deploy.sh
   ./scripts/deploy.sh
   ```

### Environment Variables in Production

Make sure to set all required environment variables in your Vercel project settings:
1. Go to your Vercel project
2. Navigate to Settings > Environment Variables
3. Add all variables from your `.env` file

## Project Structure

```
├── .github/                  # GitHub Actions workflows
├── components/               # Reusable React components
├── hooks/                    # Custom React hooks
├── lib/                      # Utility functions and API clients
├── pages/                    # Next.js pages and API routes
│   ├── api/                  # API routes
│   ├── admin/                # Admin dashboard pages
│   └── _app.tsx              # App wrapper
├── public/                   # Static assets
├── scripts/                  # Utility scripts
│   ├── deploy.sh             # Deployment script
│   └── setup-supabase.sh     # Supabase setup script
├── styles/                   # Global styles
├── supabase/                 # Supabase configuration
│   ├── migrations/           # Database migrations
│   └── functions/            # Edge functions
├── tests/                    # Test files
├── types/                    # TypeScript type definitions
├── .env.example              # Example environment variables
├── next.config.js            # Next.js configuration
├── package.json              # Project dependencies
└── README.md                 # This file
```

## Troubleshooting

### Common Issues

1. **Database Connection Issues**
   - Verify your Supabase URL and API keys
   - Check if the database is running and accessible
   - Run `supabase status` to check the status of local services

2. **Authentication Problems**
   - Ensure all OAuth providers are properly configured in Supabase
   - Check that your redirect URIs are whitelisted
   - Verify that environment variables are correctly set

3. **Storage Access Issues**
   - Make sure the storage bucket exists and has the correct permissions
   - Check that RLS policies are properly configured

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, please open an issue in the GitHub repository or contact the development team.

## Contributing

Contributions are welcome! Please read our [contributing guidelines](CONTRIBUTING.md) before submitting a pull request.
# Link your project
supabase link --project-ref your-project-ref

# Deploy functions
supabase functions deploy twilio-webhook --project-ref your-project-ref
supabase functions deploy sendgrid-webhook --project-ref your-project-ref
# ... deploy other functions
```

## Webhook Configuration

### Twilio Webhook
1. Go to Twilio Console > Phone Numbers > Manage > Active Numbers
2. Select your Twilio number
3. Under "Messaging", set the webhook URL to your deployed `twilio-webhook` function URL

### SendGrid Inbound Parse
1. Go to SendGrid Dashboard > Settings > Inbound Parse
2. Add a new hostname or use the default
3. Set the webhook URL to your deployed `sendgrid-webhook` function URL
4. Configure MX records if using a custom domain

## Testing

Run the test suite:

```bash
npm test
```

## License

MIT
