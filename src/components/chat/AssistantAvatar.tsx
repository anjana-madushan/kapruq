import Image from 'next/image';

/** Small KQ logo beside assistant messages, so replies read as KapruQ speaking. */
export default function AssistantAvatar() {
  return (
    <Image
      src="/android-chrome-192x192.png"
      alt=""
      width={28}
      height={28}
      className="mt-0.5 size-7 shrink-0 rounded-lg"
    />
  );
}
