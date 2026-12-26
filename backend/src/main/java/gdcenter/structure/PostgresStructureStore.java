package gdcenter.structure;

import gdcenter.map.MapService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class PostgresStructureStore implements StructureStore {

    private static final Logger log = LoggerFactory.getLogger(PostgresStructureStore.class);

    private final StructureRepository structureRepository;
    private final String mapId;

    public PostgresStructureStore(StructureRepository structureRepository, MapService mapService) {
        this.structureRepository = structureRepository;
        this.mapId = mapService.getMapId();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Structure> loadAll() {
        List<Structure> loaded = structureRepository.findByMapIdOrderByCreatedAtAscIdAsc(mapId)
                .stream()
                .map(StructureEntity::toDomain)
                .toList();
        log.info("Loaded {} structures from PostgreSQL for map '{}'", loaded.size(), mapId);
        return loaded;
    }

    @Override
    @Transactional
    public void applyChanges(List<Structure> upserts, List<String> removedIds) {
        if (!removedIds.isEmpty()) {
            structureRepository.deleteAllByIdInBatch(removedIds);
        }
        if (!upserts.isEmpty()) {
            List<StructureEntity> entities = upserts.stream()
                    .map(s -> StructureEntity.fromDomain(s, mapId))
                    .toList();
            structureRepository.saveAll(entities);
        }
    }
}
