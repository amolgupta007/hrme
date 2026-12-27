type Verifiable = { verification?: { status?: string | null } | null } | null | undefined;

type ClerkUserLike = {
  primaryEmailAddress?: ({ emailAddress: string } & NonNullable<Verifiable>) | null;
  emailAddresses?: Array<{ emailAddress: string } & NonNullable<Verifiable>>;
  primaryPhoneNumber?: ({ phoneNumber: string } & NonNullable<Verifiable>) | null;
  phoneNumbers?: Array<{ phoneNumber: string } & NonNullable<Verifiable>>;
};

const verified = (x: Verifiable) => x?.verification?.status === "verified";

/**
 * The email and phone a signed-in person has proven they own. Anyone can type
 * an address into their profile, so only verified ones may decide which
 * employee record or invitation they are matched to.
 */
export function verifiedIdentifiers(user: ClerkUserLike): { email: string | null; phone: string | null } {
  const email = [user.primaryEmailAddress, ...(user.emailAddresses ?? [])].find(verified);
  const phone = [user.primaryPhoneNumber, ...(user.phoneNumbers ?? [])].find(verified);
  return { email: email?.emailAddress ?? null, phone: phone?.phoneNumber ?? null };
}
