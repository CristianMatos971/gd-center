package gdcenter.structure;

import gdcenter.dto.inbound.BuildAction;
import gdcenter.dto.inbound.BuildPlaceRequestDTO;
import gdcenter.dto.inbound.BuildRemoveRequestDTO;
import gdcenter.dto.inbound.BuildUpdateRequestDTO;
import gdcenter.game.GameActionHandler;
import gdcenter.game.PlayerRegistry;
import gdcenter.game.PlayerSessionState;
import gdcenter.game.WebSocketBroadcaster;
import gdcenter.map.MapData;
import gdcenter.map.MapService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Component
public class BuildCommandProcessor implements GameActionHandler {

    private static final Logger log = LoggerFactory.getLogger(BuildCommandProcessor.class);
    private static final String RATE_LIMIT_BUCKET = "build";
    private static final int MAX_BUILD_COMMANDS_PER_SECOND = 10;
    private static final Set<String> SUPPORTED_TYPES = Set.of(
            "build_place",
            "build_update",
            "build_remove"
    );

    private final MapService mapService;
    private final PlayerRegistry playerRegistry;
    private final StructureRegistry structureRegistry;
    private final StructureValidator validator;
    private final WebSocketBroadcaster broadcaster;

    public BuildCommandProcessor(
            MapService mapService,
            PlayerRegistry playerRegistry,
            StructureRegistry structureRegistry,
            StructureValidator validator,
            WebSocketBroadcaster broadcaster
    ) {
        this.mapService = mapService;
        this.playerRegistry = playerRegistry;
        this.structureRegistry = structureRegistry;
        this.validator = validator;
        this.broadcaster = broadcaster;
    }

    @Override
    public Set<String> supportedTypes() {
        return SUPPORTED_TYPES;
    }

    @Override
    public void handle(PlayerSessionState player, String type, JsonNode payload, long nowNanos) {
        if (!player.tryConsumeRateLimit(RATE_LIMIT_BUCKET, MAX_BUILD_COMMANDS_PER_SECOND, nowNanos)) {
            broadcaster.sendBuildRejected(player.getSession(), BuildRejectionCode.RATE_LIMITED);
            return;
        }

        BuildAction action = BuildAction.fromJson(type, payload);
        MapData mapData = mapService.getMapData();

        switch (action) {
            case BuildAction.Invalid invalid -> {
                log.debug("Rejected invalid build command from {}: {}", player.getName(), invalid.reason());
                broadcaster.sendBuildRejected(player.getSession(), BuildRejectionCode.INVALID);
            }
            case BuildAction.Place place -> handlePlace(player, place.request(), mapData);
            case BuildAction.Update update -> handleUpdate(player, update.request(), mapData);
            case BuildAction.Remove remove -> handleRemove(player, remove.request());
        }
    }

    @Override
    public void onTickEnd() {
        structureRegistry.drainTickChanges().ifPresent(updateDto ->
                broadcaster.broadcastStructuresUpdate(updateDto, playerRegistry.getAllPlayers())
        );
    }

    private void handlePlace(PlayerSessionState player, BuildPlaceRequestDTO req, MapData mapData) {
        Optional<BuildRejectionCode> error = validator.validatePlace(
                req,
                mapData,
                structureRegistry.size(),
                playerRegistry.getAllPlayers()
        );
        if (error.isPresent()) {
            broadcaster.sendBuildRejected(player.getSession(), error.get());
            return;
        }

        Structure created = new Structure(
                UUID.randomUUID().toString(),
                req.kind(),
                req.x(),
                req.y(),
                req.z(),
                req.width(),
                req.height(),
                req.depth(),
                req.color().toLowerCase()
        );
        structureRegistry.add(created);
    }

    private void handleUpdate(PlayerSessionState player, BuildUpdateRequestDTO req, MapData mapData) {
        Structure existing = req != null && req.id() != null
                ? structureRegistry.getById(req.id())
                : null;

        Optional<BuildRejectionCode> error = validator.validateUpdate(
                req,
                existing != null,
                mapData,
                playerRegistry.getAllPlayers()
        );
        if (error.isPresent()) {
            broadcaster.sendBuildRejected(player.getSession(), error.get());
            return;
        }

        Structure updated = new Structure(
                existing.id(),
                existing.kind(),
                req.x(),
                req.y(),
                req.z(),
                req.width(),
                req.height(),
                req.depth(),
                req.color().toLowerCase()
        );
        structureRegistry.update(updated);
    }

    private void handleRemove(PlayerSessionState player, BuildRemoveRequestDTO req) {
        boolean exists = req != null && req.id() != null && structureRegistry.contains(req.id());
        Optional<BuildRejectionCode> error = validator.validateRemove(req, exists);
        if (error.isPresent()) {
            broadcaster.sendBuildRejected(player.getSession(), error.get());
            return;
        }

        structureRegistry.remove(req.id());
    }
}
