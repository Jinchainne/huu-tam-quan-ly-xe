import { connection } from "next/server";

const mapLocation = "Quy Nhon, Binh Dinh, Vietnam";

export async function GoogleMapEmbed() {
  await connection();

  const apiKey = process.env.GOOGLE_MAPS_EMBED_API_KEY?.trim();
  if (!apiKey) {
    return (
      <div className="fleet-map-placeholder" role="status">
        <span className="fleet-map-placeholder-pin" aria-hidden="true">⌖</span>
        <strong>Bản đồ Quy Nhơn đang chờ cấu hình</strong>
        <small>
          Thêm Google Maps Embed API key vào Vercel để hiển thị bản đồ tại đây.
        </small>
      </div>
    );
  }

  const params = new URLSearchParams({ key: apiKey, q: mapLocation, zoom: "12" });

  return (
    <iframe
      className="fleet-map-frame"
      title="Google Maps khu vực Quy Nhơn, Bình Định"
      src={`https://www.google.com/maps/embed/v1/place?${params.toString()}`}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
