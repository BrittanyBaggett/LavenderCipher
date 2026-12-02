---
title: 'Multifactor Authentication (MFA): A Practical Guide'
metaTitle: 'Multifactor Authentication Explained: Types & Setup'
description: What multifactor authentication is, how the different types compare, from text messages to passkeys and security keys, and which accounts to protect first.
category: Tools & habits
published: 2026-12-01
order: 8
featured: false
relatedTools:
  - /password-strength-checker/
  - /password-breach-checker/
references:
  - title: More than a Password (MFA)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/MFA
  - title: Implementing Phishing-Resistant MFA (fact sheet)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf
  - title: Passkeys
    publisher: FIDO Alliance
    url: https://fidoalliance.org/passkeys/
  - title: 'NIST SP 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management'
    publisher: National Institute of Standards and Technology
    url: https://csrc.nist.gov/pubs/sp/800/63/b/4/final
  - title: One simple action you can take to prevent 99.9 percent of attacks on your accounts
    publisher: Microsoft Security Blog
    url: https://www.microsoft.com/en-us/security/blog/2019/08/20/one-simple-action-you-can-take-to-prevent-99-9-percent-of-account-attacks/
---

A strong, unique password protects you from guessing and from breaches at other sites. It can’t protect you if the password itself is stolen through phishing, malware, or a breach of that very site. **Multifactor authentication (MFA)** covers that gap by requiring something more than the password.

## What “multifactor” means

Authentication factors fall into three categories:

- **Something you know:** a password, passphrase or PIN.
- **Something you have:** a phone, a hardware security key, or a device holding a passkey.
- **Something you are:** a fingerprint or face, usually used to unlock a device or key.

MFA combines at least two **different** categories. A password plus a security question isn’t MFA; both are things you know. You’ll also see the terms *two-factor authentication (2FA)* and *two-step verification*, which mean essentially the same thing for everyday purposes.

## Why it’s worth the extra step

With MFA on, a stolen password alone usually isn’t enough to get in. <span class="verify" data-verify="Microsoft's 2019 claim that MFA blocks 99.9% of automated account compromise attacks; confirm wording and whether newer data exists.">Microsoft has reported that MFA blocks the vast majority of automated attacks on accounts</span>, and U.S. and U.K. cybersecurity agencies list it among the most effective protections an individual can turn on.

## Types of MFA, from strongest to weakest

### 1. Passkeys and hardware security keys (phishing-resistant)

**Passkeys** and **FIDO2 security keys** use public-key cryptography tied to the real website’s domain. A fake site simply can’t request the right credential, so these methods resist phishing by design. <span class="verify" data-verify="Confirm CISA guidance names FIDO/WebAuthn as the gold standard / phishing-resistant MFA.">CISA describes FIDO-based authentication as the strongest, phishing-resistant form of MFA.</span>

- **Passkeys** live on your phone, computer or password manager and are unlocked with your fingerprint, face or device PIN.
- **Security keys** are small USB, NFC or Bluetooth devices you plug in or tap.

### 2. Authenticator apps and push notifications

Apps generate a six-digit code that changes every 30 seconds (often called *TOTP*), or send an approval prompt to your phone. They’re much stronger than passwords alone, but a convincing phishing site can still trick you into handing over a code. Some attackers also send repeated push prompts hoping you’ll tap “Approve” (*MFA fatigue*). Prompts that ask you to match a number are more resistant.

### 3. Text message (SMS) and voice codes

Codes sent by text are the weakest common option. They can be phished, and attackers sometimes hijack phone numbers through *SIM swapping*. Still, **SMS codes are far better than no MFA at all.** Use them where nothing stronger is offered.

### Email codes

Codes sent to your email are only as secure as your email account, which is another reason to protect email first.

## Which accounts to protect first

1. **Email**, the account that can reset all the others
2. **Password manager**
3. **Banking, payment and investment accounts**
4. **Apple, Google or Microsoft account** and your phone carrier
5. **Social media and messaging**
6. **Work and cloud storage accounts**

## Setting it up well

- Look for “Security,” “Sign-in options” or “Two-step verification” in each account’s settings.
- Prefer passkeys or security keys, then authenticator apps, then SMS.
- **Save your backup codes** somewhere safe, such as your password manager or a printed copy kept securely.
- Register more than one method (for example, two security keys, or a passkey plus an authenticator app) so losing a phone doesn’t lock you out.
- Keep your account recovery phone number and email up to date.

## MFA does not replace a good password

MFA and strong passwords protect against different things. Some services let you skip MFA on “trusted” devices, some recovery flows fall back to passwords, and not every service supports MFA. Keep using [strong, unique passwords](/learn/how-to-create-a-strong-password/), ideally stored in a [password manager](/learn/password-manager-benefits/).

## Watch out for MFA phishing

- Never share a code with anyone who contacts you, even if they claim to be support. Legitimate companies don’t ask for your codes.
- Don’t approve a sign-in prompt you didn’t start.
- If you receive unexpected codes or prompts, someone may have your password. Change it and check the account.
