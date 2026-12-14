import { memo, useEffect, useState } from "react";

type Priority = "high" | "auto" | "low";

function AvatarImage({
  src,
  priority,
  overlay = false,
  onError,
}: {
  src: string;
  priority: Priority;
  overlay?: boolean;
  onError?: (() => void) | undefined;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const opacity = failed ? 0 : overlay ? (loaded ? 1 : 0) : 1;

  return (
    <img
      className="absolute inset-0 h-full w-full rounded-full object-cover"
      src={src}
      alt=""
      loading="eager"
      fetchPriority={priority}
      decoding={priority === "high" ? "sync" : "async"}
      style={{ opacity }}
      onLoad={() => setLoaded(true)}
      onError={() => {
        setFailed(true);
        onError?.();
      }}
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
  const hasPreview = Boolean(thumbnail && thumbnail !== photo);
  const [baseFailed, setBaseFailed] = useState(false);

  useEffect(() => {
    setBaseFailed(false);
  }, [thumbnail, photo]);

  // Directory rows warm the same URLs the detail view uses. Prioritize the
  // thumbnail over its larger replacement until this person is selected.
  return (
    <div className="portal-avatar-placeholder relative rounded-full" aria-hidden="true">
      {(!photo || baseFailed) && (name.trim().charAt(0) || "?").toUpperCase()}
      {hasPreview && (
        <AvatarImage
          key={thumbnail}
          src={thumbnail}
          priority={priority}
          onError={() => setBaseFailed(true)}
        />
      )}
      {photo && (
        <AvatarImage
          key={photo}
          src={photo}
          priority={hasPreview && priority !== "high" ? "low" : priority}
          overlay={hasPreview}
          onError={hasPreview ? undefined : () => setBaseFailed(true)}
        />
      )}
    </div>
  );
});
