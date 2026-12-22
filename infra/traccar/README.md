# Traccar nội bộ cho Hữu Tâm

Thư mục này triển khai Traccar bằng Docker cho mạng nội bộ hoặc VPN.

## Chuẩn bị

1. Máy chủ cài Docker Engine + Docker Compose.
2. Sao chép `.env.example` thành `.env`, thay mật khẩu.
3. Chỉ mở `8082` trong mạng tin cậy/VPN.
4. Port `5055` là cổng OsmAnd dùng app Android gửi vị trí.

```sh
cd infra/traccar
cp .env.example .env
# sửa .env
docker compose up -d
docker compose ps
```

Traccar web: `http://<server-vpn>:8082`.

Không public port ra Internet nếu không có VPN/firewall/WAF; nếu phải truy cập ngoài, dùng VPN hoặc reverse proxy với TLS.

Sau khi đăng nhập lần đầu, tạo Device và dùng Device identifier trùng với mã gửi trong app Android.
