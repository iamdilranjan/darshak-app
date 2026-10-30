# Asks for a Supabase personal access token (input hidden), uploads the branded
# sign-in emails, then forgets the token. Create a token at
# https://supabase.com/dashboard/account/tokens
$secure = Read-Host -AsSecureString "Paste your Supabase access token (sbp_...)"
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:SUPABASE_ACCESS_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  node "$PSScriptRoot\push-auth-emails.mjs"
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  Remove-Item Env:SUPABASE_ACCESS_TOKEN -ErrorAction SilentlyContinue
}
