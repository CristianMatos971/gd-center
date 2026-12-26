package gdcenter.map;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "map_spawn_points")
public class MapSpawnPointEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "map_id", length = 64, nullable = false)
    private String mapId;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "x", nullable = false)
    private double x;

    @Column(name = "y", nullable = false)
    private double y;

    @Column(name = "z", nullable = false)
    private double z;

    @Column(name = "yaw", nullable = false)
    private double yaw;

    protected MapSpawnPointEntity() {
    }

    public MapData.SpawnPoint toDomain() {
        return new MapData.SpawnPoint(x, y, z, yaw);
    }
}
