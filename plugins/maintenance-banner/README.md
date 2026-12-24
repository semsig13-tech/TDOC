# TDOC Maintenance Banner

Quartz component that displays a dismissible service-maintenance notice in the portal header.

Configure the component in `quartz.config.yaml`. Set `enabled: true`, then provide ISO-8601 timestamps with an explicit UTC offset and an IANA time-zone name.

The banner is visible from site build time until the configured end time. It shows the full planned maintenance interval and automatically hides when the end time is reached. Closing it hides it for the current browser tab session.

Example:
```yaml
  - source: ./plugins/maintenance-banner
    enabled: true
    options:
      enabled: true
      title: "Плановые сервисные работы"
      message: "В указанный период портал может быть временно недоступен."
      start: "2026-12-10T22:00:00+03:00"
      end: "2026-12-11T02:00:00+03:00"
      timeZone: "Europe/Moscow"
    layout:
      position: header
      priority: 1
```
