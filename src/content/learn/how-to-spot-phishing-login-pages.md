---
title: How to Spot a Fake Login Page
metaTitle: 'How to Spot a Fake Login Page (Phishing) Before You Type'
description: Practical checks for spotting fake login pages, why the padlock doesn't mean a site is safe, and what to do if you already typed your password.
category: How attacks work
published: 2026-12-23
order: 12
featured: false
relatedTools:
  - /password-breach-checker/
  - /random-password-generator/
references:
  - title: Recognize and Report Phishing
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/secure-our-world/recognize-and-report-phishing
  - title: How To Recognize and Avoid Phishing Scams
    publisher: U.S. Federal Trade Commission
    url: https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams
  - title: Implementing Phishing-Resistant MFA (fact sheet)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf
---

The strongest password in the world doesn't help if you type it into a fake website. Phishing pages copy real login screens pixel for pixel, so you can't rely on how a page looks. You can rely on a few checks that take seconds.

## The one check that matters most: the address

The page's design can be copied perfectly. The **domain name** in the address bar can't.

### Read the domain from right to left

The real domain is the part just before the first single slash, read from the right. For `https://accounts.example.com/login`:

- `example.com` is the domain that controls the page.
- `accounts.` is a subdomain, which `example.com` chose.

Now compare these tricks:

| Address | Who actually controls it |
| --- | --- |
| `https://example.com.login-secure.net/` | `login-secure.net`, not example.com |
| `https://example-support.com/` | `example-support.com`, a different domain |
| `https://examp1e.com/` | `examp1e.com`, a lookalike with the number 1 |
| `https://secure.example.com/` | `example.com` (genuine) |

Attackers also use letters from other alphabets that look identical to Latin letters. If anything about the address feels off, don't type your password.

### The padlock doesn't mean "safe"

The padlock (HTTPS) means your connection to *that* site is encrypted. It says nothing about whether the site is honest. Phishing sites can get HTTPS certificates as easily as anyone else, and most of them have one.

## Let your password manager be your second opinion

A password manager fills in passwords only on the domain where you saved them. If you're on a page that looks exactly like your bank but your password manager doesn't offer to fill your login, **stop**. That's one of the most reliable phishing warnings you can get.

Don't "fix" it by copying the password from the manager and pasting it in. That defeats the protection.

## Red flags in the message that sent you there

Most phishing starts with an email, text, chat message or social media message. Warning signs:

- **Urgency or fear:** "Your account will be suspended in 24 hours," "Unusual sign-in detected."
- **Too good to be true:** refunds, prizes, unclaimed packages.
- **A link where you'd normally type the address yourself**, such as your bank or email provider.
- **Mismatched sender:** the display name says your bank, but the actual address is something else.
- **QR codes** in emails or on posters that take you to a login page. Phone screens hide the full address, so check it carefully before signing in.

The safest habit: **don't sign in from links in messages.** Open the app, use a bookmark, or type the address yourself.

## Modern phishing can steal codes too

Some phishing kits sit between you and the real website, passing everything through in real time. You see a working login page, enter your password and your six-digit code, and the attacker uses both instantly. Text-message codes, authenticator-app codes and push approvals can all be captured this way.

<span class="verify" data-verify="Confirm CISA guidance identifies FIDO/WebAuthn (passkeys, security keys) as phishing-resistant, unlike OTP/SMS/push.">Passkeys and hardware security keys resist this, because they're tied to the real website's domain and won't work on a fake one.</span> Where a site offers passkeys, they're the best protection against phishing. See [Passkeys explained](/learn/passkeys-explained/).

## A 10-second routine before typing a password

1. **How did I get here?** If it was a link in a message, be suspicious.
2. **What's the domain?** Read it right to left.
3. **Did my password manager offer to fill it in?** If not, find out why before typing anything.

## If you already typed your password

Act quickly. Minutes matter.

1. **Go to the real site directly** (not through the link) and change the password.
2. **Change it anywhere else you used the same password.**
3. **Check for changes the attacker may have made:** recovery email and phone, forwarding rules in email, new devices or sessions, connected apps. Sign out of other sessions.
4. **Turn on multifactor authentication**, or switch to a passkey if offered.
5. **If it was a work account**, tell your IT or security team right away. They may be able to block the attacker.
6. **If you entered card details**, call your card issuer.
7. **Report the phishing message** to the impersonated company and your email provider. In the U.S., you can also report it to the FTC.

Then check the [breach checker](/password-breach-checker/) and consider whether this account was using a password you should retire everywhere.

## The bottom line

Phishing works by imitating appearances, so check the things that can't be imitated: the real domain, and whether your password manager or passkey recognizes the site. Combined with unique passwords and [multifactor authentication](/learn/multifactor-authentication/), that stops the vast majority of phishing attempts.
