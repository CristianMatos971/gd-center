package gdcenter.map;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "maps")
public class MapEntity {

    @Id
    @Column(name = "id", length = 64, nullable = false)
    private String id;

    @Column(name = "version", nullable = false)
    private int version;

    @Column(name = "name", length = 128, nullable = false)
    private String name;

    @Column(name = "sky_color", length = 7, nullable = false)
    private String skyColor;

    @Column(name = "ground_y", nullable = false)
    private double groundY;

    @Column(name = "ground_color", length = 7, nullable = false)
    private String groundColor;

    @Column(name = "min_x", nullable = false)
    private double minX;

    @Column(name = "max_x", nullable = false)
    private double maxX;

    @Column(name = "min_z", nullable = false)
    private double minZ;

    @Column(name = "max_z", nullable = false)
    private double maxZ;

    @Column(name = "build_grid", nullable = false)
    private double buildGrid;

    @Column(name = "build_min_size", nullable = false)
    private double buildMinSize;

    @Column(name = "build_max_size", nullable = false)
    private double buildMaxSize;

    @Column(name = "build_max_structures", nullable = false)
    private int buildMaxStructures;

    @Column(name = "build_max_y", nullable = false)
    private double buildMaxY;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "physics_id", nullable = false)
    private PhysicsConfigEntity physics;

    protected MapEntity() {
    }

    public String getId() {
        return id;
    }

    public int getVersion() {
        return version;
    }

    public String getName() {
        return name;
    }

    public String getSkyColor() {
        return skyColor;
    }

    public double getGroundY() {
        return groundY;
    }

    public String getGroundColor() {
        return groundColor;
    }

    public double getMinX() {
        return minX;
    }

    public double getMaxX() {
        return maxX;
    }

    public double getMinZ() {
        return minZ;
    }

    public double getMaxZ() {
        return maxZ;
    }

    public double getBuildGrid() {
        return buildGrid;
    }

    public double getBuildMinSize() {
        return buildMinSize;
    }

    public double getBuildMaxSize() {
        return buildMaxSize;
    }

    public int getBuildMaxStructures() {
        return buildMaxStructures;
    }

    public double getBuildMaxY() {
        return buildMaxY;
    }

    public PhysicsConfigEntity getPhysics() {
        return physics;
    }
}
