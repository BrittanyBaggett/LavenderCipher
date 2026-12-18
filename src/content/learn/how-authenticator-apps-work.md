---
title: How Authenticator Apps Work
metaTitle: 'How Authenticator Apps Work: Codes, Backups and Limits'
description: How authenticator apps generate six-digit codes without the internet, how to back them up safely, switch phones, and where they fall short.
category: Tools & habits
published: 2027-01-13
order: 15
featured: false
relatedTools:
  - /password-strength-checker/
references:
  - title: 'RFC 6238: TOTP: Time-Based One-Time Password Algorithm'
    publisher: Internet Engineering Task Force (IETF)
    url: https://datatracker.ietf.org/doc/html/rfc6238
  - title: 'RFC 4226: HOTP: An HMAC-Based One-Time Password Algorithm'
    publisher: Internet Engineering Task Force (IETF)
    url: https://datatracker.ietf.org/doc/html/rfc4226
  - title: More than a Password (MFA)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/MFA
  - title: 'NIST SP 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management'
    publisher: National Institute of Standards and Technology
    url: https://csrc.nist.gov/pubs/sp/800/63/b/4/final
---

Authenticator apps add a second step to signing in: after your password, you type a six-digit code from your phone that changes every 30 seconds. They're one of the easiest ways to make your accounts much harder to take over. Here's how they work, how to avoid getting locked out, and where they fall short.

## How the codes work (no internet needed)

When you set up an authenticator app, the website shows you a **QR code**. That QR code contains a **shared secret**, a random key that only the website and your app know.

From then on, both sides calculate the same code independently:

1. Take the shared secret.
2. Take the current time, counted in 30-second steps.
3. Combine them with a cryptographic function (HMAC) and shorten the result to six digits.

Because your phone and the website do the same calculation with the same secret and the same time, they get the same code, without your phone ever contacting the website. That's why authenticator apps work in airplane mode. This method is an open standard called **TOTP** (time-based one-time password), defined in RFC 6238.

A few practical consequences:

- **Your phone's clock matters.** If it's far off, codes won't match. Keep automatic time settings on.
- **Each code expires quickly**, so a code someone sees over your shoulder is useless a minute later.
- **The QR code is the secret.** Never share a screenshot of it, and don't scan setup QR codes someone sends you.

## Why they're better than text-message codes

| | Text message (SMS) codes | Authenticator app codes |
| --- | --- | --- |
| Needs mobile signal | Yes | No |
| Vulnerable to SIM swapping | Yes | No |
| Can be intercepted on the phone network | Possible | No |
| Can be phished on a fake site | Yes | Yes |

That last row is important.

## Where authenticator apps fall short

### They can be phished

A convincing fake login page can ask for your password **and** your current code, then pass both to the real site within seconds. Authenticator codes stop attackers who only have your password, but not a well-built real-time phishing kit. <span class="verify" data-verify="Confirm CISA guidance classifies app-based OTP as not phishing-resistant, unlike FIDO/WebAuthn.">For phishing resistance, security agencies recommend passkeys or hardware security keys instead.</span>

So check the address before typing any code, and use [passkeys](/learn/passkeys-explained/) where a site offers them.

### Push notifications can be abused

Some apps ask you to tap **Approve** instead of typing a code. Attackers who have your password sometimes send prompt after prompt, hoping you'll approve one just to make them stop. Never approve a sign-in you didn't start. If you get unexpected prompts, someone has your password: change it.

## Don't get locked out: backups

The most common problem with authenticator apps isn't hacking. It's losing your phone and every code with it.

1. **Save backup codes.** When you turn on two-step sign-in, most sites offer one-time recovery codes. Store them in your password manager or print them and keep them somewhere safe.
2. **Consider an app with encrypted backup or sync.** Several authenticator apps, and many password managers, can back up your codes. Make sure the backup is protected by a strong password and, ideally, its own MFA.
3. **Add a second method** where sites allow it, such as a passkey or security key, so one lost device doesn't lock you out.

### Should my password manager store my codes?

Storing codes in your password manager is convenient and far better than not using two-step sign-in at all. The trade-off is that your password and second factor then live in one place. For most accounts that's a reasonable choice. For your most important accounts, such as your email and the password manager itself, keeping the second factor separate (a different app, a passkey or a security key) is stronger.

## Switching to a new phone

Plan this before you wipe or trade in the old phone:

1. **Use the app's transfer or backup feature**, if it has one, and confirm the codes appear on the new phone.
2. **Or re-enroll each account:** sign in on the new phone, turn two-step sign-in off and on again (or use the "change authenticator" option), and scan a new QR code.
3. **Test a few accounts** on the new phone before removing anything from the old one.
4. **Keep the old phone** until everything works.

## Setting one up

1. Install an authenticator app from your phone's official app store. Use a well-known app with good reviews.
2. In an account's security settings, choose **Authenticator app** (sometimes called "two-step verification" or "2FA").
3. Scan the QR code, then enter the six-digit code to confirm.
4. **Save the backup codes** shown at the end.
5. Start with your email, then banking and your password manager. Our [MFA guide](/learn/multifactor-authentication/) explains which accounts to prioritize.

## The bottom line

Authenticator apps are a big step up from passwords alone and from text-message codes. Back them up so you don't get locked out, never approve prompts you didn't start, check the address before typing a code, and move to passkeys for your most important accounts as they become available.
