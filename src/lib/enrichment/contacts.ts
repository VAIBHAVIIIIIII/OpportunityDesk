export interface EnrichedContact {
  name: string;
  title: string | null;
  email: string | null;
  email_verified: boolean;
  profile_url: string | null;
  source: "hunter" | "apollo";
}

export async function findCompanyContacts(domain: string): Promise<EnrichedContact[]> {
  // Prefer Hunter.io Domain Search if configured; fall back to Apollo People Search
  if (process.env.HUNTER_API_KEY) {
    const url = new URL("https://api.hunter.io/v2/domain-search");
    url.searchParams.set("domain", domain);
    url.searchParams.set("limit", "5");
    url.searchParams.set("api_key", process.env.HUNTER_API_KEY);

    const res = await fetch(url.toString());
    if (res.ok) {
      const json = (await res.json()) as {
        data?: {
          emails?: Array<{
            value?: string;
            first_name?: string;
            last_name?: string;
            position?: string;
            linkedin?: string;
            verification?: { status?: string };
          }>;
        };
      };

      const contacts = (json.data?.emails ?? [])
        .filter((e) => e.value && (e.first_name || e.last_name))
        .map((e) => ({
          name: `${e.first_name ?? ""} ${e.last_name ?? ""}`.trim(),
          title: e.position ?? null,
          email: e.value ?? null,
          email_verified: e.verification?.status === "valid",
          profile_url: e.linkedin ?? null,
          source: "hunter" as const,
        }));

      if (contacts.length > 0) return contacts;
    }
  }

  if (process.env.APOLLO_API_KEY) {
    const res = await fetch("https://api.apollo.io/api/v1/mixed_people/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": process.env.APOLLO_API_KEY,
      },
      body: JSON.stringify({
        q_organization_domains: domain,
        person_titles: [
          "CTO",
          "VP Engineering",
          "Head of Engineering",
          "Engineering Manager",
          "Founder",
          "Co-Founder",
        ],
        per_page: 5,
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        people?: Array<{
          name?: string;
          title?: string;
          email?: string;
          email_status?: string;
          linkedin_url?: string;
        }>;
      };

      return (json.people ?? [])
        .filter((p) => p.name)
        .map((p) => ({
          name: p.name!,
          title: p.title ?? null,
          email: p.email ?? null,
          email_verified: p.email_status === "verified",
          profile_url: p.linkedin_url ?? null,
          source: "apollo" as const,
        }));
    }
  }

  // Graceful fallback: caller prompts manual outreach when empty
  return [];
}
