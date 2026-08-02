let usingStub = false;

export function markUsingStubModel() {
	usingStub = true;
}

export function isUsingStubModel() {
	return usingStub;
}
