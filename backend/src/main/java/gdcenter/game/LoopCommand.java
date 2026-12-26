package gdcenter.game;

import gdcenter.dto.inbound.BuildAction;
import gdcenter.dto.inbound.JoinRequestDTO;
import gdcenter.dto.inbound.PlayerInputDTO;
import org.springframework.web.socket.WebSocketSession;

public sealed interface LoopCommand permits
        LoopCommand.JoinCommand,
        LoopCommand.InputCommand,
        LoopCommand.BuildCommand,
        LoopCommand.LeaveCommand {

    record JoinCommand(WebSocketSession session, JoinRequestDTO request) implements LoopCommand {}

    record InputCommand(String sessionId, PlayerInputDTO input) implements LoopCommand {}

    record BuildCommand(String sessionId, BuildAction action) implements LoopCommand {}

    record LeaveCommand(String sessionId) implements LoopCommand {}
}
