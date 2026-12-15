package hre.dev.springboot_backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import hre.dev.springboot_backend.model.Event;
import hre.dev.springboot_backend.model.EventHistory;
import hre.dev.springboot_backend.model.Notification;
import hre.dev.springboot_backend.model.UserNotification;
import hre.dev.springboot_backend.util.GeometryUtil;

public record UserNotificationResponseDTO(
        Long notificationId,
        Long eventId,
        String location,
        PointDTO point,
        String change,
        String content,
        boolean read,
        LocalDateTime readAt,
        LocalDateTime createdAt,
        List<String> zoneNames) {

    public static UserNotificationResponseDTO mapToDTO(UserNotification un) {
        return mapToDTO(un, List.of());
    }

    public static UserNotificationResponseDTO mapToDTO(UserNotification un, List<String> zoneNames) {
        Notification n = un.getNotification();
        EventHistory eh = n.getEventHistory();
        Event event = eh.getEvent();
        return new UserNotificationResponseDTO(
                n.getId(),
                event.getId(),
                event.getLocation(),
                GeometryUtil.toPointDTO(event.getPoint()),
                eh.getChange(),
                eh.getContent(),
                un.isRead(),
                un.getReadAt(),
                eh.getCreatedAt(),
                zoneNames == null ? List.of() : List.copyOf(zoneNames));
    }
}
