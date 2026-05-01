#!/usr/bin/env node
require('dotenv').config();
const { google } = require('googleapis');
const readline = require('readline');

const CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;
const REDIRECT_URI = 'urn:ietf:wg:oauth:2.0:oob';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Missing GMAIL_CLIENT_ID or GMAIL_CLIENT_SECRET in server/.env');
  process.exit(1);
}

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
const SCOPES = ['https://mail.google.com/'];

const url = oAuth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: SCOPES,
});

console.log('\n1) Visit this URL in a browser and authorize the app:\n');
console.log(url + '\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('2) Paste the authorization code here: ', async (code) => {
  try {
    const r = await oAuth2Client.getToken(code.trim());
    console.log('\nTokens:\n', JSON.stringify(r.tokens, null, 2));
    if (r.tokens.refresh_token) {
      console.log('\nCopy the refresh_token into server/.env as GMAIL_REFRESH_TOKEN');
    } else {
      console.log('\nNo refresh_token returned. Try re-authorizing with prompt=consent, or use the OAuth2 Playground.');
    }
  } catch (err) {
    console.error('Error getting token:', err.message || err);
  } finally {
    rl.close();
  }
});
