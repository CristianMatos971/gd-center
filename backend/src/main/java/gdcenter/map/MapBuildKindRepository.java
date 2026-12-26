package gdcenter.map;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MapBuildKindRepository extends JpaRepository<MapBuildKindEntity, MapBuildKindId> {
    List<MapBuildKindEntity> findByMapId(String mapId);
}
