#!/bin/bash

# Exit on error
set -e

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "Supabase CLI not found. Please install it first.
    On macOS: brew install supabase/tap/supabase
    On Linux: https://supabase.com/docs/guides/cli"
    exit 1
fi

# Load environment variables from .env file
if [ -f .env ]; then
    # Export only the variables we need, excluding comments and empty lines
    export $(grep -v '^#' .env | grep -v '^$' | xargs)
else
    echo "Error: .env file not found. Please create one from .env.example"
    exit 1
fi

# Check if required variables are set
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ] || [ -z "$NEXT_PUBLIC_SUPABASE_ANON_KEY" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ] || [ -z "$NEXT_PUBLIC_SUPABASE_PROJECT_ID" ]; then
    echo "Error: Required Supabase environment variables are not set in .env file"
    exit 1
fi

echo "Setting up Supabase project: $NEXT_PUBLIC_SUPABASE_URL"

# Link to the Supabase project
echo "Linking to Supabase project..."
supabase link --project-ref "$NEXT_PUBLIC_SUPABASE_PROJECT_ID" --project-url "$NEXT_PUBLIC_SUPABASE_URL"

# Apply migrations from the migrations directory
if [ -d "supabase/migrations" ]; then
    echo "Applying database migrations..."
    for migration in $(ls supabase/migrations/*.sql | sort); do
        echo "Applying migration: $migration"
        supabase db execute --file "$migration" --linked
    done
else
    echo "No migrations found in supabase/migrations/"
fi

# Create storage bucket for receipts if it doesn't exist
echo "Setting up storage..."
if ! supabase storage list | grep -q 'receipts'; then
    echo "Creating storage bucket 'receipts'..."
    supabase storage create receipts --public false
    
    echo "Setting up storage policies..."
    supabase sql --file - --db-url "$NEXT_PUBLIC_SUPABASE_URL" <<SQL
-- Allow authenticated users to upload files
CREATE POLICY "Allow uploads for authenticated users" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'receipts' AND
    (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to view their own files
CREATE POLICY "Allow read access to own files" ON storage.objects
FOR SELECT USING (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own files
CREATE POLICY "Allow updates to own files" ON storage.objects
FOR UPDATE USING (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own files
CREATE POLICY "Allow deletes for own files" ON storage.objects
FOR DELETE USING (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
);
SQL
else
    echo "Storage bucket 'receipts' already exists, skipping creation."
fi

echo ""
echo "✅ Supabase setup completed successfully!"
echo "   Dashboard: https://supabase.com/dashboard/project/$NEXT_PUBLIC_SUPABASE_PROJECT_ID"
echo "   API URL: $NEXT_PUBLIC_SUPABASE_URL"
echo ""
echo "Next steps:"
echo "1. Run 'npm run dev' to start the development server"
echo "2. Open http://localhost:3000 in your browser"
echo ""

