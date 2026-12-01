export const PRIVACY_POLICY_URL = "https://fablabromagna.org/trasparenza"

/**
 * Privacy policy link for `<Trans components={{ policy: privacyPolicyLink }}>`.
 * The tag is `<policy>`, not `<link>`: Trans parses translations as HTML and
 * `link` is a void element, so its text would be dropped. Opens in a new tab
 * so forms keep their input.
 */
export const privacyPolicyLink = (
  <a
    href={PRIVACY_POLICY_URL}
    target="_blank"
    rel="noopener noreferrer"
    className="font-medium text-foreground underline underline-offset-4"
  />
)
