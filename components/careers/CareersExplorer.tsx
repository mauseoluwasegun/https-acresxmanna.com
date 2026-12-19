"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export type CareerRole = {
  id: string;
  slug: string;
  title: string;
  /** Localised team label shown to the reader. */
  team: string;
  /** Language-independent key used for grouping. */
  teamKey: string;
  location: string;
  employmentType: string;
};

const ALL = "all";

/**
 * Anthropic-style careers listing: roles are grouped into collapsible teams
 * with an open-role count, and can be narrowed with a team dropdown, an office
 * dropdown and a free-text search.
 */
export function CareersExplorer({ roles }: { roles: CareerRole[] }) {
  const t = useTranslations("pages.careers");
  const [team, setTeam] = useState(ALL);
  const [office, setOffice] = useState(ALL);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const offices = useMemo(
    () => Array.from(new Set(roles.map((role) => role.location))).sort(),
    [roles],
  );

  const visibleTeams = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const groups = new Map<
      string,
      { key: string; label: string; roles: CareerRole[] }
    >();

    for (const role of roles) {
      if (team !== ALL && role.teamKey !== team) continue;
      if (office !== ALL && role.location !== office) continue;
      if (
        needle &&
        !`${role.title} ${role.team} ${role.location} ${role.employmentType}`
          .toLowerCase()
          .includes(needle)
      ) {
        continue;
      }

      const group = groups.get(role.teamKey);
      if (group) group.roles.push(role);
      else
        groups.set(role.teamKey, {
          key: role.teamKey,
          label: role.team,
          roles: [role],
        });
    }

    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [roles, team, office, query]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          value={team}
          onChange={(event) => setTeam(event.target.value)}
          aria-label={t("allTeams")}
          className="rounded-soft border border-cream-100 bg-white px-4 py-3 font-sans text-body-md text-charcoal-900"
        >
          <option value={ALL}>{t("allTeams")}</option>
          {Array.from(new Map(roles.map((role) => [role.teamKey, role.team])))
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
        </select>

        <select
          value={office}
          onChange={(event) => setOffice(event.target.value)}
          aria-label={t("allOffices")}
          className="rounded-soft border border-cream-100 bg-white px-4 py-3 font-sans text-body-md text-charcoal-900"
        >
          <option value={ALL}>{t("allOffices")}</option>
          {offices.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          className="rounded-soft border border-cream-100 bg-white px-4 py-3 font-sans text-body-md text-charcoal-900 placeholder:text-charcoal-700"
        />
      </div>

      <div className="mt-12 hidden grid-cols-[1fr_auto_auto] gap-6 border-b border-charcoal-700 pb-3 sm:grid">
        <span className="font-sans text-micro font-bold uppercase text-charcoal-700">
          {t("teamColumn")}
        </span>
        <span className="font-sans text-micro font-bold uppercase text-charcoal-700">
          {t("roleColumn")}
        </span>
        <span className="font-sans text-micro font-bold uppercase text-charcoal-700">
          {t("locationColumn")}
        </span>
      </div>

      {visibleTeams.length === 0 ? (
        <p className="py-16 text-center font-sans text-body-lg text-charcoal-700">
          {t("noResults")}
        </p>
      ) : (
        <ul>
          {visibleTeams.map((group) => {
            const isOpen = expanded === group.key;
            return (
              <li key={group.key} className="border-b border-cream-100">
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : group.key)}
                  aria-expanded={isOpen}
                  aria-label={
                    isOpen
                      ? t("collapseTeam", { team: group.label })
                      : t("expandTeam", { team: group.label })
                  }
                  className="grid w-full grid-cols-[1fr_auto_auto] items-center gap-6 py-5 text-left transition-colors hover:bg-cream-50"
                >
                  <span className="font-display text-heading-1 font-bold text-charcoal-900">
                    {group.label}
                  </span>
                  <span className="font-sans text-body-md text-charcoal-700">
                    {t("openRoles", { count: group.roles.length })}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`text-2xl leading-none text-charcoal-700 transition-transform ${
                      isOpen ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>

                {isOpen && (
                  <ul className="pb-4">
                    {group.roles.map((role) => (
                      <li key={role.id}>
                        <Link
                          href={`/careers/${role.slug}`}
                          className="grid grid-cols-[1fr_auto_auto] items-center gap-6 rounded-soft px-3 py-4 transition-colors hover:bg-cream-100"
                        >
                          <span className="font-sans text-body-lg font-bold text-charcoal-900">
                            {role.title}
                          </span>
                          <span className="hidden font-sans text-body-md text-charcoal-700 sm:block">
                            {role.employmentType}
                          </span>
                          <span className="font-sans text-body-md text-charcoal-700">
                            {role.location}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
