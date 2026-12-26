package gdcenter.map;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MapSpawnPointRepository extends JpaRepository<MapSpawnPointEntity, Long> {
    List<MapSpawnPointEntity> findByMapIdOrderBySortOrderAsc(String mapId);
}
