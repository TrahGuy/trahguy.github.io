import { inputs } from '../../src/content/inputs';
import { missingInputs } from '../../src/lib/readiness';

// The publish gate: red until every input Maykel owes is in. The failure lists what is still missing.
test('every input Maykel owes is in', () => expect(missingInputs(inputs)).toEqual([]));
