package gdcenter.map;

import java.io.Serializable;
import java.util.Objects;

public class MapBuildKindId implements Serializable {

    private String mapId;
    private String kind;

    public MapBuildKindId() {
    }

    public MapBuildKindId(String mapId, String kind) {
        this.mapId = mapId;
        this.kind = kind;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof MapBuildKindId that)) return false;
        return Objects.equals(mapId, that.mapId) && Objects.equals(kind, that.kind);
    }

    @Override
    public int hashCode() {
        return Objects.hash(mapId, kind);
    }
}
