export default function AdSlot({ placement }: { placement: string }) {
  return <aside className="ad-slot" aria-label={`Advertisement placement: ${placement}`} data-ad-placement={placement}>
    <span>Advertisement · Display space reserved for publisher-approved ads</span>
  </aside>;
}
