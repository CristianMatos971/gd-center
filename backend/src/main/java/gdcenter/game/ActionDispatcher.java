package gdcenter.game;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class ActionDispatcher {

    private final List<GameActionHandler> handlers;
    private final Map<String, GameActionHandler> handlersByType;

    public ActionDispatcher(List<GameActionHandler> handlers) {
        this.handlers = List.copyOf(handlers);
        Map<String, GameActionHandler> map = new HashMap<>();
        for (GameActionHandler handler : handlers) {
            for (String type : handler.supportedTypes()) {
                GameActionHandler existing = map.put(type, handler);
                if (existing != null) {
                    throw new IllegalStateException("Duplicate GameActionHandler for message type: " + type);
                }
            }
        }
        this.handlersByType = Map.copyOf(map);
    }

    public boolean supports(String type) {
        return handlersByType.containsKey(type);
    }

    public void dispatch(PlayerSessionState player, String type, JsonNode payload, long nowNanos) {
        GameActionHandler handler = handlersByType.get(type);
        if (handler != null) {
            handler.handle(player, type, payload, nowNanos);
        }
    }

    public void onTickEnd() {
        for (GameActionHandler handler : handlers) {
            handler.onTickEnd();
        }
    }
}
