package gdcenter.map;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

@Entity
@Table(name = "map_build_kinds")
@IdClass(MapBuildKindId.class)
public class MapBuildKindEntity {

    @Id
    @Column(name = "map_id", length = 64, nullable = false)
    private String mapId;

    @Id
    @Column(name = "kind", length = 16, nullable = false)
    private String kind;

    @Column(name = "width", nullable = false)
    private double width;

    @Column(name = "height", nullable = false)
    private double height;

    @Column(name = "depth", nullable = false)
    private double depth;

    @Column(name = "color", length = 7, nullable = false)
    private String color;

    protected MapBuildKindEntity() {
    }

    public String getKind() {
        return kind;
    }

    public BuildConfig.KindSpec toDomain() {
        return new BuildConfig.KindSpec(width, height, depth, color);
    }
}
