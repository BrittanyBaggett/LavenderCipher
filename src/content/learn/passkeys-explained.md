---
title: 'Passkeys Explained: Will They Replace Passwords?'
metaTitle: 'Passkeys Explained: How They Work and Why They Matter'
description: What passkeys are, how they sign you in without a password, why they resist phishing, and how to start using them safely today.
category: Tools & habits
published: 2026-12-18
order: 10
featured: false
relatedTools:
  - /password-strength-checker/
  - /passphrase-generator/
references:
  - title: Passkeys
    publisher: FIDO Alliance
    url: https://fidoalliance.org/passkeys/
  - title: passkeys.dev (developer and user resources)
    publisher: FIDO Alliance and W3C community
    url: https://passkeys.dev/
  - title: 'Web Authentication: An API for accessing Public Key Credentials, Level 2'
    publisher: W3C
    url: https://www.w3.org/TR/webauthn-2/
  - title: Implementing Phishing-Resistant MFA (fact sheet)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf
---

You may have seen a prompt asking you to "create a passkey" when you sign in to an account. Passkeys are designed to replace passwords for many sign-ins, and they fix the two biggest problems with passwords: people reuse them, and people can be tricked into typing them into fake websites. Here's how they work and how to start using them.

## What a passkey is

A passkey is a sign-in credential made of a **pair of cryptographic keys**:

- A **private key**, which stays on your device or in your password manager and is never sent to the website.
- A **public key**, which the website stores. It can check signatures made by your private key, but it can't be used to sign in.

When you sign in, the website sends a one-time challenge. Your device signs it with the private key after you unlock it with your fingerprint, face, PIN or screen lock. The website checks the signature with the public key, and you're in.

Your fingerprint or face never leaves your device. It only unlocks the private key locally, in the same way it unlocks your phone.

Passkeys are built on open standards from the FIDO Alliance and the W3C (often called FIDO2 and WebAuthn), and they're supported by Apple, Google and Microsoft platforms as well as many password managers.

## Why passkeys are safer than passwords

### Nothing to steal from the website

With passwords, a breached website can leak your password, or a hash attackers can [try to crack](/learn/how-password-cracking-works/). With passkeys, the website only stores public keys. A stolen database of public keys doesn't let anyone sign in as you.

### They can't be reused

Every passkey is unique to one website. There's no way to reuse it, so [credential stuffing](/learn/why-password-reuse-is-dangerous/), the attack where leaked passwords are tried on other sites, simply doesn't work.

### They resist phishing

This is the biggest advantage. A passkey is tied to the website's real domain. If you land on a fake login page at a lookalike address, your device has no passkey for that domain, so there's nothing to hand over, however convincing the page looks. <span class="verify" data-verify="Confirm CISA's phishing-resistant MFA guidance describes FIDO/WebAuthn as phishing-resistant and its strongest recommended option.">U.S. cybersecurity guidance treats this kind of FIDO-based sign-in as the strongest, phishing-resistant form of authentication.</span>

### No guessing

A passkey isn't something a person chose, so there's no weak pattern to guess and no need for a [strength checker](/password-strength-checker/).

## Synced vs. device-bound passkeys

There are two main kinds:

- **Synced passkeys** are stored in a password manager or your platform's keychain (for example, Apple's iCloud Keychain or Google Password Manager) and sync across your devices. If you get a new phone, your passkeys come with you. Most people use this kind.
- **Device-bound passkeys** live on a single physical device, such as a hardware security key, and never leave it. They're common in workplaces with strict security requirements.

Synced passkeys trade a little security for a lot of convenience: their safety depends on the account that syncs them, so protect that account with a strong passphrase and multifactor authentication.

## Signing in on someone else's computer

If you need to sign in on a computer that doesn't have your passkey, many sites offer a QR code. You scan it with your phone, which confirms you're physically nearby (usually over Bluetooth) and then approves the sign-in. Your passkey stays on your phone.

## Will passkeys replace passwords?

Not overnight. Many sites don't support passkeys yet, and most that do still keep a password, email link or text message as a backup way in. That matters because an account is only as strong as its weakest sign-in method. Until passwords disappear entirely:

- Keep a **strong, unique password** on every account, even ones where you use a passkey.
- Keep **multifactor authentication** turned on.
- Store your **recovery codes** safely.

## How to start using passkeys

1. **Start with your most important accounts**: email, then your Apple, Google or Microsoft account, then banking. Look in each account's security settings for "Passkeys" or "Sign-in options."
2. **Choose where to save it.** Your phone's built-in keychain works well. If you use a password manager that supports passkeys, saving them there keeps everything in one place across all your devices.
3. **Add more than one.** If the site allows it, register a passkey on a second device or a security key, so losing one device doesn't lock you out.
4. **Check your recovery options.** Make sure your recovery email and phone number are current, and save any backup codes.

## The bottom line

Passkeys are one of the biggest improvements in everyday account security in years: nothing to remember, nothing to reuse, and very little for phishers to steal. Turn them on wherever they're offered, and keep strong, unique passwords and [multifactor authentication](/learn/multifactor-authentication/) in place for everything else.
