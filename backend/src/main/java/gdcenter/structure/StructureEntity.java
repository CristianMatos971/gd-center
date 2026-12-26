package gdcenter.structure;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "structures")
public class StructureEntity {

    @Id
    @Column(name = "id", length = 36, nullable = false)
    private String id;

    @Column(name = "map_id", length = 64, nullable = false)
    private String mapId;

    @Column(name = "kind", length = 16, nullable = false)
    private String kind;

    @Column(name = "x", nullable = false)
    private double x;

    @Column(name = "y", nullable = false)
    private double y;

    @Column(name = "z", nullable = false)
    private double z;

    @Column(name = "width", nullable = false)
    private double width;

    @Column(name = "height", nullable = false)
    private double height;

    @Column(name = "depth", nullable = false)
    private double depth;

    @Column(name = "color", length = 7, nullable = false)
    private String color;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected StructureEntity() {
    }

    public static StructureEntity fromDomain(Structure structure, String mapId) {
        StructureEntity entity = new StructureEntity();
        Instant now = Instant.now();
        entity.id = structure.id();
        entity.mapId = mapId;
        entity.kind = structure.kind();
        entity.x = structure.x();
        entity.y = structure.y();
        entity.z = structure.z();
        entity.width = structure.width();
        entity.height = structure.height();
        entity.depth = structure.depth();
        entity.color = structure.color();
        entity.createdAt = now;
        entity.updatedAt = now;
        return entity;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Structure toDomain() {
        return new Structure(id, kind, x, y, z, width, height, depth, color);
    }
}
