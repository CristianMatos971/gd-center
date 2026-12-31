package gdcenter.game;

import tools.jackson.databind.JsonNode;

import java.util.Set;

public interface GameActionHandler {
    Set<String> supportedTypes();
    void handle(PlayerSessionState player, String type, JsonNode payload, long nowNanos);
    default void onTickEnd() {}
}
