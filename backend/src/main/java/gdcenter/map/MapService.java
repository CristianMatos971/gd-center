package gdcenter.map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MapService {

    private final String mapId;
    private final MapData mapData;

    public MapService(
            @Value("${gdcenter.map.id:ufgd-campus}") String mapId,
            MapRepository mapRepository,
            MapSpawnPointRepository spawnPointRepository,
            MapBuildKindRepository buildKindRepository
    ) {
        this.mapId = mapId;
        this.mapData = loadAndValidate(mapId, mapRepository, spawnPointRepository, buildKindRepository);
    }

    private static MapData loadAndValidate(
            String mapId,
            MapRepository mapRepository,
            MapSpawnPointRepository spawnPointRepository,
            MapBuildKindRepository buildKindRepository
    ) {
        MapEntity entity = mapRepository.findById(mapId)
                .orElseThrow(() -> new IllegalStateException("Map not found in database: " + mapId));

        List<MapData.SpawnPoint> spawnPoints = spawnPointRepository.findByMapIdOrderBySortOrderAsc(mapId)
                .stream()
                .map(MapSpawnPointEntity::toDomain)
                .toList();

        Map<String, BuildConfig.KindSpec> kinds = new LinkedHashMap<>();
        for (MapBuildKindEntity kindEntity : buildKindRepository.findByMapId(mapId)) {
            kinds.put(kindEntity.getKind(), kindEntity.toDomain());
        }

        BuildConfig buildConfig = new BuildConfig(
                entity.getBuildGrid(),
                entity.getBuildMinSize(),
                entity.getBuildMaxSize(),
                entity.getBuildMaxStructures(),
                entity.getBuildMaxY(),
                Map.copyOf(kinds)
        );

        MapData combined = new MapData(
                entity.getVersion(),
                entity.getName(),
                new MapData.Sky(entity.getSkyColor()),
                new MapData.Ground(entity.getGroundY(), entity.getGroundColor()),
                new MapData.Bounds(entity.getMinX(), entity.getMaxX(), entity.getMinZ(), entity.getMaxZ()),
                spawnPoints,
                entity.getPhysics().toDomain(),
                buildConfig
        );
        combined.validate();
        return combined;
    }

    public String getMapId() {
        return mapId;
    }

    public MapData getMapData() {
        return mapData;
    }
}
