#!/bin/bash

# Exit on error
set -e

# Load environment variables
if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
else
    echo ".env file not found. Please create one from .env.example"
    exit 1
fi

# Build the Next.js application
echo "Building Next.js application..."
npm run build

# Deploy to Vercel
echo "Deploying to Vercel..."
vercel --prod --confirm

# Deploy Supabase functions
echo "Deploying Supabase functions..."
supabase functions deploy twilio-webhook --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID
supabase functions deploy sendgrid-webhook --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID
supabase functions deploy process-ocr --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID
supabase functions deploy sync-projects --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID
supabase functions deploy notify-employee --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID
supabase functions deploy admin-approve --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID

# Set up cron jobs
echo "Setting up cron jobs..."
supabase functions schedules create sync-projects --cron '0 2 * * *' --project-ref $NEXT_PUBLIC_SUPABASE_PROJECT_ID

echo "Deployment completed successfully!"
