package gdcenter.game;

import gdcenter.dto.inbound.JoinRequestDTO;
import gdcenter.dto.inbound.PlayerInputDTO;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.JsonNode;

public sealed interface LoopCommand permits
        LoopCommand.JoinCommand,
        LoopCommand.InputCommand,
        LoopCommand.ActionCommand,
        LoopCommand.LeaveCommand {

    record JoinCommand(WebSocketSession session, JoinRequestDTO request) implements LoopCommand {}

    record InputCommand(String sessionId, PlayerInputDTO input) implements LoopCommand {}

    record ActionCommand(String sessionId, String type, JsonNode payload) implements LoopCommand {}

    record LeaveCommand(String sessionId) implements LoopCommand {}
}
