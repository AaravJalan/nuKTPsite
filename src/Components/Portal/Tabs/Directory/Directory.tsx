import React, { useMemo } from "react";
import { graduationYear } from "./directoryModel";
import ProfileAvatar from "./ProfileAvatar";
import {
  FunnelIcon,
  MagnifyingGlassIcon,
  ChevronRightIcon,
} from "@heroicons/react/20/solid";
import { Menu, MenuButton, MenuItem, MenuItems, Transition } from "@headlessui/react";

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}

function toSearchableString(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function toDisplayString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function filterDirectory(directory: Record<string, Record<string, UserProfileType>>, alumni: boolean, searchVal: string, showType: string) {
  function profileIncludesSearch(profile: any, search_val: string) {
    if (alumni && graduationYear(profile).includes(search_val)) return true;
    const searches = alumni
      ? ["name", "major", "majors", "workplace", "graduation_year", "linkedin", "instagram", "github"]
      : ["about", "email", "internships", "linkedin", "instagram", "github", "major", "majors", "minor", "minors", "name", "role", "year"];
    for (var i = 0; i < searches.length; i++) {
      const searchableValue = toSearchableString(Array.isArray(profile[searches[i]]) ? profile[searches[i]].join(" ") : profile[searches[i]]);
      if (searchableValue.includes(search_val)) {
        return true;
      }
    }
    return false;
  }

  function profMatchesShowType(elem: any): boolean {
    if (alumni) return showType === "Everyone" || graduationYear(elem) === showType;
    const role = toDisplayString(elem?.role);
    const isExecRole = /^(VP of|President|Vice President|Co-President|Treasurer|Secretary)/i.test(role);
    if (showType === "Everyone") {
      return true;
    } else if (showType === "Exec Board") {
      return isExecRole;
    } else {
      return (
        role.length > 0 &&
        (role === showType || (showType === "Member" && isExecRole))
      );
    }
  }

  function profileMatches(profile: any): boolean {
    if (searchVal === "" && showType === "Everyone") {
      return true;
    } else {
      return (
        profMatchesShowType(profile) &&
        profileIncludesSearch(profile, searchVal)
      );
    }
  }

  let count = 0;
  const groups = Object.entries(directory).map(([letter, people]) => {
    const offset = count;
    const rows = Object.entries(people).filter(([, person]) => profileMatches(person));
    count += rows.length;
    return { letter, rows, offset };
  }).filter(group => group.rows.length);
  return { groups, count };
}

// Queue every avatar, but give the first screen priority over offscreen rows.
const FIRST_SCREEN_ROWS = 10;

function Directory(props: any) {
  const alumni = props.population === "alumni";
  const [searchVal, setSearchVal] = React.useState("");
  const [showType, setShowType] = React.useState("Everyone");

  function searchBarChange(val: string) {
    setSearchVal(val.toLowerCase());
  }

  function funnelChange(val: string) {
    setShowType(val);
  }

  const { groups, count } = useMemo(
    () => filterDirectory(props.directory, alumni, searchVal, showType),
    [props.directory, alumni, searchVal, showType]
  );

  return (
    <aside
      className={classNames(
        props.dir_vis && !props.loading
          ? "order-first flex flex-col"
          : "hidden",
        props.loading ? "" : "xl:order-first xl:flex xl:flex-col",
        "portal-directory-list w-full xl:w-96 flex-shrink-0 border-r border-gray-200"
      )}
    >

      <div
        className="cursor-pointer w-full flex bg-gray-50 shadow"
        onClick={props.handler}
      >
        <nav
          className="ml-auto flex items-start px-4 py-3 sm:px-6 lg:px-8 xl:hidden"
          aria-label="Breadcrumb"
        >
          <a className="cursor-pointer inline-flex items-center space-x-3 text-sm font-medium text-gray-900">
            <span className="select-none">Profile</span>
            <ChevronRightIcon
              className="-ml-2 h-5 w-5 text-gray-400"
              aria-hidden="true"
            />
          </a>
        </nav>
      </div>
      <div className="px-6 pt-6 pb-4">
        <h2 className="text-lg font-bold bg-gradient-to-r from-blue-700 to-indigo-500 bg-clip-text text-transparent">{alumni ? "Alumni Directory" : "Member Directory"}</h2>
        {searchVal === "" && showType === "Everyone" && (
          <p className="mt-1 text-sm text-gray-600">
            Search directory of {count} {alumni ? "alumni" : "members"}
          </p>
        )}
        {!(searchVal === "" && showType === "Everyone") && (
          <p className="mt-1 text-sm text-gray-600">
            Showing {count} search result
            {count != 1 && "s"}
          </p>
        )}
        <form className="mt-6 flex" onSubmit={(event) => event.preventDefault()}>
          <div className="min-w-0 flex-1">
            <label htmlFor="search" className="sr-only">
              Search
            </label>
            <div className="relative rounded-md shadow-sm">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <MagnifyingGlassIcon
                  className="h-5 w-5 text-gray-400"
                  aria-hidden="true"
                />
              </div>
              <input
                type="search"
                name="search"
                id="search"
                onChange={(type) => {
                  searchBarChange(type.target.value);
                }}
                className="block w-full rounded-md border-gray-300 pl-10 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Search"
                autoComplete="off"
                spellCheck="false"
                autoCorrect="off"
              />
            </div>
          </div>
          <Menu as="div" className="relative inline-block text-left">
            <div>
              <MenuButton aria-label={alumni ? "Filter alumni" : "Filter members"} className="portal-directory-filter inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
                <FunnelIcon
                  className="h-5 w-5 text-gray-400"
                  aria-hidden="true"
                />
              </MenuButton>
            </div>

            <Transition
              as={React.Fragment}
              enter="transition ease-out duration-100"
              enterFrom="transform opacity-0 scale-95"
              enterTo="transform opacity-100 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="transform opacity-100 scale-100"
              leaveTo="transform opacity-0 scale-95"
            >
              <MenuItems className="z-[500] absolute right-0 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                <div className="py-1">
                  {(alumni ? ["Everyone", ...Array.from(new Set(Object.values(props.directory).flatMap((group: any) => Object.values(group).map(graduationYear)).filter(Boolean))).sort().reverse()] : ["Everyone", "Exec Board", "Member", "Pledge"]).map((filter: any) => (
                    <MenuItem key={filter}>{({ focus }) => <button type="button" onClick={() => funnelChange(filter)} className={classNames(focus ? "bg-gray-100 text-gray-900" : "text-gray-700", "block w-full text-left px-4 py-2 text-sm")}>
                      {filter === "Everyone" ? "Everyone" : alumni ? `Class of ${filter}` : filter === "Pledge" ? "Pledges" : filter === "Member" ? "Members" : filter}
                    </button>}</MenuItem>
                  ))}
                </div>
              </MenuItems>
            </Transition>
          </Menu>
          <button
            type="submit"
            className="hidden justify-center rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <FunnelIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
            <span className="sr-only">Search</span>
          </button>
        </form>
      </div>
      {count === 0 && <p role="status" className="px-6 py-4 text-sm text-gray-500">No matching {alumni ? "alumni" : "members"}.</p>}

      <nav
        className="min-h-0 flex-1 overflow-y-auto pb-[120px] sm:pb-[61px]"
        aria-label="Directory"
      >
        {groups.map(({ letter, rows, offset }) => (
          <div key={letter} className="relative">
            <ul role="list" className="relative z-0 divide-y divide-gray-200">
              {rows.map(([uid, person], index) => {
                const personName = toDisplayString(person?.name) || "Member";
                const personRole = toDisplayString(person?.role);
                const gradYear = alumni ? graduationYear(person) : "";
                const roleLabel = gradYear || personRole;
                const roleStyle = alumni ? "alumni" : /^pledge$/i.test(personRole.trim()) ? "pledge" : /^(VP of|President|Vice President|Co-President|Treasurer|Secretary)/i.test(personRole) ? "exec" : "member";
                return (
                  <li key={uid}>
                    <button
                      type="button"
                      onClick={() => props.onSelectProfile(uid)}
                      aria-pressed={uid === props.activeProfile}
                      className={classNames(
                        "portal-directory-member relative flex items-center transition-colors"
                      )}
                    >
                      <div className="flex flex-shrink-0 items-center">
                        <ProfileAvatar
                          profile={person}
                          name={personName}
                          priority={offset + index < FIRST_SCREEN_ROWS ? "auto" : "low"}
                        />
                      </div>
                      <div className="portal-directory-person">
                          <span className="portal-directory-name">
                            {personName}
                          </span>
                          {roleLabel && <span className="portal-directory-role" data-role={roleStyle}>{roleLabel}</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

export default Directory;
