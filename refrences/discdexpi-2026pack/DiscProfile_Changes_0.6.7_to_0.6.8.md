# DiscProfile Model Comparison Report

### Class Modelling and Symbol Library: Version 0.6.7 → Version 0.6.8

**Prepared:** 21 December 2026  
**Prepared for:** Users of the DiscProfile DEXPI extension model

## 1. Purpose and Scope

This report documents all differences between the version 0.6.7 and version 0.6.8 releases of the DiscProfile DEXPI extension model — the information model that defines equipment classes, attributes, and graphical symbols used across the DiscProfile profile.

Files compared:

*  DiscProfile.xml (v0.6.7 → v0.6.8)
*  Plant.xml (as delivered with v0.6.7 → as delivered with v0.6.8)

`Plant.xml` — the DEXPI 2.0.0 Plant model — is byte-identical in the two releases.

`Profile.xml` (the metamodel with the validation rules), `DiscProfile_FL0.xml` and `DiscProfile_FL10.xml` are not covered by this comparison.

The DiscProfile.xml review covers the class model (new, removed and modified classes and attributes), the type-code packages, the usage constraint (profile scope) and the symbol library (graphical objects, label templates and their linkage to classes). Line endings (CRLF or LF) are ignored. There are no other cosmetic differences between the two files: every changed line is accounted for in this report.

The comparison was produced by a line-by-line diff of the two model files, and by structurally parsing both files and comparing their class definitions, data properties, enumerations, type codes, constraint objects and symbol catalogue entries.

## 2. Summary of Changes

| Model Element | v0.6.7 | v0.6.8 | Net Change |
|---|---|---|---|
| Concrete Classes | 192 | 195 | +3 (3 added) |
| Abstract Classes | 4 | 4 | No change |
| Class Extensions | 30 | 31 | +1 (1 added, 1 modified) |
| Data Properties on extensions | 141 | 143 | +2 (3 added, 1 removed) |
| Enumerations | 3 | 3 | No change |
| Type-code packages | 5 | 5 | No change (32 codes) |
| Symbols (graphical) | 354 | 360 | +6 |
| Symbol variants | 401 | 407 | +6 |
| Label templates | 476 | 481 | +5 |
| Symbols modified | — | 3 | ND0045, ND0135, ND0316 |
| Allowed classes (UsageConstraint) | 293 | 296 | +3 / −0 |
| Allowed properties (UsageConstraint) | 328 | 330 | +3 / −1 |

This is a small release, but it is **not purely additive**. The reference `PipingNetworkSegmentExtension.PlantArea`, which was introduced in 0.6.7, has been removed. The area code is now a text attribute on the segment, `AreaCodeRepresentation`, and label symbol ND0316 has been changed to show it.

*Counts are taken directly from the two files. Data properties include all `DataProperty`/`ReferenceProperty`/`CompositionProperty` elements on class extensions. The 0.6.7 counts agree with the 0.6.6 → 0.6.7 report.*

### 2.1 Version Stamping

| Item | v0.6.7 | v0.6.8 |
|---|---|---|
| `Model/@uri` (DiscProfile) | `http://www.to.define/DiscProfile/0.6.7` | `http://www.to.define/DiscProfile/0.6.8` |
| `Profile` import source | `http://www.dexpi.org/specification/Temp/Profile/0.6.7` | `http://www.dexpi.org/specification/Temp/Profile/0.6.8` |
| `MetaData/version` (DiscProfile) | `0.6.7` | `0.6.8` |
| `Core` / `MetaData` / `Plant` imports | DEXPI 2.0.0 | DEXPI 2.0.0 (unchanged) |

Tooling that matches on the exact model URI or `Profile` import URI must be updated.

## 3. Class Model Changes

### 3.1 New Concrete Classes

| Class Name | Superclass | RDL Label | RDL URI | Symbol |
|---|---|---|---|---|
| FirewaterMonitor | `Plant/Piping.PipingComponent` | FIREWATER MONITOR | `http://data.posccaesar.org/rdl/RDS485549` | ND0322 |
| FirewaterMonitorWithFoam | `Plant/Piping.PipingComponent` | FIREWATER MONITOR WITH FOAM | `http://noaka.org/rdl/FirewaterMonitorWithFoam` | ND0323 |
| PipeSlopeRatioBreak | `/InformationModel.LogicalBreak` | PIPE SLOPE RATIO BREAK | `http://noaka.org/rdl/PipeSlopeRatioBreak` | — |

- None of the new classes has attributes of its own. The two firewater monitors are PipingComponents, so the attributes of `PipingComponentExtension` (such as `ObjectDisplayName`, `TagType` and `Sequence`) apply to them.
- `PipeSlopeRatioBreak` is the eighth LogicalBreak subclass, next to AreaBreak, HeatTracingBreak, InsulationBreak, LineIdBreak, NominalDiameterBreak, PipingClassBreak and ScopeBreak. The slope ratio itself is the existing attribute `PipingNetworkSegmentExtension.PipeSlopeRatio`, which the new label symbol ND0325 shows (§4.1.2).

No concrete or abstract classes were removed or modified.

### 3.2 Class Extensions and Attributes

**New class extension**

| Class Extension | Extends | Attributes |
|---|---|---|
| FlangeExtension | `Plant/Piping.Flange` | NominalDiameterRepresentation |

**New attributes (3)**. All are optional (`lower="0" upper="1"`).

| Class Extension | Attribute | Data Type | Description | RDL URI |
|---|---|---|---|---|
| FlangeExtension | NominalDiameterRepresentation | Undefined \| String | Nominal diameter for the flange | `http://sandbox.dexpi.org/rdl/NominalDiameterRepresentationAssignmentClass` |
| PipingNetworkSegmentExtension | AreaCodeRepresentation | Undefined \| String | Area code for piping segment | `http://noaka.org/rdl/AreaCodeRepresentationAssignmentClass` |
| PipingNetworkSegmentExtension | RemovableSpoolRepresentation | Undefined \| String | Text to indicate removable spool | `http://noaka.org/rdl/RemovableSpoolRepresentationAssignmentClass` |

**Removed attribute (1)**

| Class Extension | Attribute | Data Type | Note |
|---|---|---|---|
| PipingNetworkSegmentExtension | PlantArea | Reference → `Plant/PlantStructure.PlantArea` (0..1) | Introduced in 0.6.7. The area code is now given as text in `AreaCodeRepresentation` |

Notes:

- Files made for 0.6.7 that use the `PlantArea` reference on a PipingNetworkSegment must be changed to use `AreaCodeRepresentation`.
- The Plant class `PlantArea` and its attribute `PlantAreaIdentificationCode` are still allowed in the profile. Only the reference from the segment is removed.
- `RemovableSpoolRepresentation` is an attribute on the segment. The existing class `RemovableSpool` (symbol ND0262) is unchanged.

No existing attribute changed its data type, multiplicity, description or RDL URI.

### 3.3 Enumerations and Type-Code Packages

All three enumerations (BlindPosition, PlugState, ValvePosition) and all five type-code packages (32 codes) are unchanged.

### 3.4 Profile Scope (UsageConstraint)

**Allowed classes**: 3 added, 0 removed (293 → 296).

| Change | Entry |
|---|---|
| Added | `DiscProfile.InformationModel.FirewaterMonitor` |
| Added | `DiscProfile.InformationModel.FirewaterMonitorWithFoam` |
| Added | `DiscProfile.InformationModel.PipeSlopeRatioBreak` |

**Allowed properties**: 3 added, 1 removed (328 → 330).

| Change | Entry |
|---|---|
| Added | `DiscProfile.InformationModel.FlangeExtension.NominalDiameterRepresentation` |
| Added | `DiscProfile.InformationModel.PipingNetworkSegmentExtension.AreaCodeRepresentation` |
| Added | `DiscProfile.InformationModel.PipingNetworkSegmentExtension.RemovableSpoolRepresentation` |
| Removed | `DiscProfile.InformationModel.PipingNetworkSegmentExtension.PlantArea` |

## 4. Symbol Library Changes

Total symbols: 354 → 360. No symbols were removed. 6 were added and 3 were modified. Label template objects rose from 476 to 481.

### 4.1 New Symbols

All six have one variant, and rotation, mirroring and resizing in X and Y are allowed. The numbers ND0326 and ND0327 are not used in this release.

#### 4.1.1 Piping components

| Symbol | Description | Linked Class (`MetaData/usage`) | Nodes | Bounding Box | Label templates |
|---|---|---|---|---|---|
| ND0322 | Firewater Monitor | `DiscProfile.InformationModel.FirewaterMonitor` | 2 Piping: (5, 0), (-5, 0) | (-5, -5) – (5, 5) | **A** `<ObjectDisplayName>` (CenterTop) |
| ND0323 | Firewater Monitor With Foam | `DiscProfile.InformationModel.FirewaterMonitorWithFoam` | 2 Piping: (5, 0), (-5, 0) | (-5, -5) – (5, 5) | **A** `<ObjectDisplayName>` (CenterTop) |
| ND0324 | Thermowell | `DiscProfile.InformationModel.Thermowell` | 2 Piping: (2, 0), (-2, 0)<br>1 Instrumentation: (0, -10) | (-2, -10) – (2, 0) | None |

- ND0322 and ND0323 have the same graphics: a square with a circle and a diagonal arrow. The circle is transparent in ND0322 and solid in ND0323.
- ND0324 is a second symbol for the class `Thermowell`. The existing symbol ND0021 is unchanged. It has two piping nodes only, while ND0324 also has an instrumentation node at the top of the well.

#### 4.1.2 Labels

All have `Core.Diagram.Label` as their usage class. They are text-only labels with no graphics, no nodes and a 0 × 0 bounding box, in the same way as ND0314–ND0321. All have a single CenterCenter label.

| Symbol | Description | Label templates |
|---|---|---|
| ND0325 | PipeSlopeRatio | **A** `<PipeSlopeRatio>` |
| ND0328 | ObjectDisplayName | **A** `<ObjectDisplayName>` |
| ND0329 | RemovableSpoolRepresentation | **A** `<RemovableSpoolRepresentation>` |

### 4.2 Modified Symbols

#### 4.2.1 Label text (2 symbols)

| Symbol | Description | Change |
|---|---|---|
| ND0045 | Mechanical Joint | Label A, second line: `<JointConnectionSize>` → `<NominalDiameterRepresentation>`. The first line, `<ObjectDisplayName>`, is unchanged. |
| ND0316 | PlantAreaIdentificationCode → AreaCodeRepresentation | Label A `<PlantAreaIdentificationCode>` → `<AreaCodeRepresentation>`. The symbol description is changed in the same way. |

- ND0045 follows up a change made in 0.6.7, when `MechanicalJoint.JointConnectionSize` was removed from the class model but was still used in the label.
- ND0316 follows the change from `PlantArea` to `AreaCodeRepresentation` (§3.2).

#### 4.2.2 Graphics (1 symbol)

| Symbol | Description | Change |
|---|---|---|
| ND0135 | Flow T. Orifice Plate | The centre line now has an opening. The upper half runs from y = -4 to y = -1.125 (was y = 0), and the lower half from y = 1 (was y = 0) to y = 4. Bounding box, nodes and class linkage are unchanged. |

No other symbol had changes to geometry, nodes, labels, transformation flags, class linkage, variants, conditions or type codes.

### 4.3 Removed Symbols

None.
