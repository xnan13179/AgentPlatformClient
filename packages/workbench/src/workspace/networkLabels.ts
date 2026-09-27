export function zoneName(subnet: string, demo: boolean) {
  return demo
    ? {
        "10.10.0.0/24": "核心区",
        "10.10.10.0/24": "办公区",
        "10.10.20.0/24": "服务器区",
        "10.10.30.0/24": "DMZ",
      }[subnet] || subnet
    : subnet;
}
