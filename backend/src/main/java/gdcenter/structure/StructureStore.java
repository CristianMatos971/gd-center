package gdcenter.structure;

import java.util.List;

public interface StructureStore {
    List<Structure> loadAll();
    void applyChanges(List<Structure> upserts, List<String> removedIds);
}
