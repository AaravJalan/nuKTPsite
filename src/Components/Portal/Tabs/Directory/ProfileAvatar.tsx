import { memo, useState } from "react";

type Priority = "high" | "auto" | "low";

function AvatarImage({ src, priority }: { src: string; priority: Priority }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      className="absolute inset-0 h-full w-full rounded-full object-cover"
      src={src}
      alt=""
      loading="eager"
      fetchPriority={priority}
      decoding="async"
      style={{ opacity: loaded ? 1 : 0 }}
      onLoad={() => setLoaded(true)}
    />
  );
}

export default memo(function ProfileAvatar({ profile, name, priority }: {
  profile: UserProfileType;
  name: string;
  priority: Priority;
}) {
  const url = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const thumbnail = url(profile.pfp_thumb_link);
  const photo = url(profile.pfp_large_link) || thumbnail || url(profile.profile_pic_link);
  const hasPreview = thumbnail && thumbnail !== photo;

  // Directory rows warm the same URLs the detail view uses. Prioritize the
  // thumbnail over its larger replacement until this person is selected.
  return (
    <div className="portal-avatar-placeholder relative rounded-full" aria-hidden="true">
      {(name.trim().charAt(0) || "?").toUpperCase()}
      {hasPreview && <AvatarImage key={thumbnail} src={thumbnail} priority={priority} />}
      {photo && (
        <AvatarImage
          key={photo}
          src={photo}
          priority={hasPreview && priority !== "high" ? "low" : priority}
        />
      )}
    </div>
  );
});
